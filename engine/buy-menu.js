import { createTeamEconomy } from './combat/slots.js';
import { ammoLabel } from './combat/arsenal.js';
import { MATCH_ROUND_CONFIG } from './rules/config.js';

// Solo and network play share all rendering, navigation and purchase intent.
// The adapter supplies the latest player state and settles orders on its host.
export function createBuyMenu({rounds, nameOf, onOpen, onClose, notify, denied, unsupported}) {
  const {t, itemName:buyLabel} = CPCombatUI;
  const make = (tag, className, value) => {
    const element = document.createElement(tag);
    element.className = className;
    if (value) element.textContent = value;
    return element;
  };
  function write(node, value) { if (node.textContent !== value) node.textContent = value; }
  let cursor = 0, buttons = [], category = 0, shopState;
  const pending = new Map();
  const shop = make('section', 'cp-match-shop');
  shop.hidden = true;
  shop.setAttribute('role','dialog');
  const shopTitle = make('h2', '', 'Buy equipment');
  const shopFunds = make('p', 'cp-shop-funds');
  const shopList = make('div', 'cp-shop-list');
  const shopHeader = make('header', 'cp-shop-header');
  shopHeader.append(shopTitle, shopFunds);
  shop.setAttribute('aria-label',t('Buy menu','Menu d’achat'));
  const shopPreview = make('div', 'cp-shop-preview');
  const previewLabel = make('span', ''), previewValue = make('b', '');
  const previewArt = make('span',''), previewDetail = make('div','cp-preview-detail');
  const previewItem = make('span','');
  previewDetail.append(previewItem,previewLabel,previewValue);
  shopPreview.append(previewArt, previewDetail);
  const shopActions = make('footer', 'cp-shop-actions');
  const shopFeedback = make('p', 'cp-shop-feedback');
  shopFeedback.setAttribute('role', 'status');
  const shopHint = make('p','cp-shop-hint',t('Right-click or repeat the number to refund.',
    'Clic droit ou même chiffre pour un remboursement.'));
  const shopMain = make('div','cp-shop-main');
  shopMain.append(shopHeader, shopList, shopPreview, shopHint, shopFeedback, shopActions);
  shop.append(shopMain);
  const teamEconomy = createTeamEconomy(shop);

  const open = () => !shop.hidden;
  function openShop(section = 0) {
    if (!rounds.canBuy) {
      notify(t('Buy equipment in your team’s buy zone while buy time is open.',
        'Achats permis dans votre zone pendant la période d’achat.'),2.5);
      return;
    }
    const wasOpen = open();
    shop.hidden = false;
    category = section;
    cursor = 0;
    shopFeedback.textContent = '';
    paintShop();
    if (!wasOpen) onOpen();
  }
  function closeShop() {
    if (!open()) return;
    shop.hidden = true;
    onClose();
  }
  function update() {
    if (!open()) return;
    if (!rounds.canBuy) return closeShop();
    if (shopState !== shopFingerprint(rounds.human)) paintShop();
    else teamEconomy(rounds.human,rounds.state.players,nameOf);
  }
  function shopCursor(scroll = true) {
    const selected = buttons[cursor];
    buttons.forEach((button, index) => button.classList.toggle('selected', index === cursor));
    if (scroll) selected?.scrollIntoView({block:'nearest'});
    const item = selected?.item;
    shopPreview.hidden = !item;
    if (!item) return;
    if (item.category) {
      const offers = CZ.buyMenu(rounds.human.team,item.category,rounds.items());
      CPCombatUI.putIcon(previewArt,offers[0]?.id,'buy');
      write(previewItem,buyLabel(item.label));
      write(previewLabel,t('Items in category','Articles dans la catégorie'));
      write(previewValue,String(offers.length));
      return;
    }
    const reason = unavailable(item);
    const balance = rounds.human.money - item.price;
    if (category) shopActions.children[1].lastChild.data = ' ' + (item.refund && (reason || balance < 0)
      ? t('Refund','Rembourser') : t('Buy','Acheter'));
    CPCombatUI.putIcon(previewArt,item.id,'buy');
    const refund = rounds.refundPrice(item.id);
    if (refund) {
      write(previewItem,buyLabel(item.id));
      write(previewLabel,t('After refund','Solde après remboursement'));
      write(previewValue,'$' + (rounds.human.money + refund));
      return;
    }
    write(previewItem,buyLabel(item.id) + ' · $' + item.price);
    write(previewLabel, reason ? t('Availability','Disponibilité') : balance < 0 ? t('Short by','Il manque') : t('After purchase','Solde après achat'));
    write(previewValue, reason || '$' + Math.abs(balance));
  }
  function unavailable(item) {
    return unsupported?.(item.id) ? t('Unavailable online','Indisponible en ligne') :
      CPCombatUI.unavailable(item,rounds.human,MATCH_ROUND_CONFIG);
  }
  function shopFingerprint(p) {
    // Taking a hit, completing a reload or picking up gear can change the
    // available purchases and refunds without changing the player's cash.
    return JSON.stringify([p.money,p.armor,p.helmet,p.hasDefusalKit,p.nvg,p.grenades,
      p.inventory,p.ammo,p.reload?.weapon,rounds.grenadePrimed,p.refundPrices]);
  }
  function paintShop() {
    if (!open()) return;
    teamEconomy(rounds.human,rounds.state.players,nameOf);
    const offers = rounds.items();
    const entries = CZ.buyMenu(rounds.human.team, category, offers);
    const heading = category && CZ.buyMenu(rounds.human.team,0,offers).find(e => e.category === category);
    write(shopTitle, heading ? t('Buy / ','Achat / ') + buyLabel(heading.label) : t('Buy menu','Menu d’achat'));
    write(shopFunds, '$' + Math.floor(rounds.human.money));
    buttons = entries.map((entry, index) => {
      const button = make('button','cp-shop-item');
      button.type = 'button';
      button.item = entry;
      button.dataset.key = entry.key;
      button.dataset.slot = entry.slot || 'menu';
      const key = make('kbd','cp-shop-key',String(entry.key));
      const label = make('span','cp-shop-label',buyLabel(entry.category ? entry.label : entry.id));
      button.append(key, label);
      if (entry.slot) {
        button.dataset.item = entry.id;
        const ammo = entry.slot === 'ammo';
        const reason = unavailable(entry);
        const refund = entry.refund = rounds.refundPrice(entry.id);
        const disabled = !refund && (!!reason || rounds.human.money < entry.price);
        const icon = CPCombatUI.icon(entry.id, 'buy', {variant:disabled ? 'dim' : 'base'});
        if (icon) button.append(icon);
        if (ammo && entry.weapon && entry.count) label.append(make('small','cp-ammo-caliber',ammoLabel(entry.ammoType,t) + ' · +' + entry.count));
        if (refund && !reason && entry.price <= rounds.human.money)
          label.append(make('small','cp-ammo-caliber',t('Click to buy','Clic pour acheter') + ' · $' + entry.price));
        const price = make('span','cp-ammo-price',refund ? '+$'+refund : (unsupported?.(entry.id) ? '' : reason) || '$' + entry.price);
        button.append(price);
        button.classList.toggle('refundable',!!refund);
        button.setAttribute('aria-disabled',String(disabled));
        button.oncontextmenu = event => {
          event.preventDefault();
          point();
          if (!unsupported?.(entry.id)) purchase(entry.id,false,true);
        };
      }
      const point = () => { if (cursor !== index) { cursor = index; shopCursor(false); } };
      button.onpointermove = point;
      button.onfocus = point;
      button.onclick = () => { point(); choose(entry, false); };
      return button;
    });
    shopList.replaceChildren(...buttons);
    function action(key, name, activate) {
      const button = make('button', '');
      button.type = 'button';
      button.append(make('kbd', '', key), ' ' + name);
      button.onclick = activate;
      return button;
    }
    const footer = category ? [
      action('←', t('Back','Retour'), backToCategories),
      action(t('Enter','Entrée'), t('Buy','Acheter'), () => choose(buttons[cursor]?.item, false)),
    ] : [
      action('F1', buyLabel('autobuy'), () => choose({id:'autobuy'}, false)),
      action('F2', buyLabel('rebuy'), () => choose({id:'rebuy'}, false)),
    ];
    shopActions.replaceChildren(...footer, action('B', t('Close','Fermer'), () => closeShop()));
    cursor = Math.max(0, Math.min(cursor, buttons.length - 1));
    shopCursor();
    shopState = shopFingerprint(rounds.human);
  }

  async function purchase(id, fillReserve, refund = false) {
    const player = rounds.human.id, number = rounds.state.round;
    // A repeated digit can arrive before the host acknowledges the first
    // order. Preserve the refund intent without predicting cash or gear.
    const order = {refund};
    pending.set(id,order);
    const ok = await (refund ? rounds.refund(id) : rounds.buy(id,{fillReserve}));
    if (pending.get(id) !== order) return;
    pending.delete(id);
    if (ok == null || rounds.human?.id !== player || rounds.state?.round !== number) return;
    const label = buyLabel(id);
    const offer = !ok && rounds.items().find(i => i.id === id);
    const message = refund ? (ok ? t('Refunded · ','Remboursé · ') : t('Refund unavailable · ','Remboursement impossible · ')) + label :
      ok ? t('Purchased · ','Achat effectué · ') + label :
      offer && rounds.human.money < offer.price ? t('Insufficient funds','Fonds insuffisants') :
      t('Purchase unavailable · ','Achat impossible · ') + label;
    if (!ok) denied();
    if (open()) { write(shopFeedback,message); paintShop(); }
    else notify(message,1.5);
  }
  function choose(entry, number = false) {
    if (!entry) return;
    if (entry.slot && (number && (pending.get(entry.id)?.refund === false || entry.refund || rounds.refundPrice(entry.id)) ||
        entry.refund && (unavailable(entry) || rounds.human.money < entry.price))) {
      purchase(entry.id,false,true);
      return;
    }
    if (entry.slot && (unavailable(entry) || rounds.human.money < entry.price)) {
      write(shopFeedback, unavailable(entry) || t('Insufficient funds','Fonds insuffisants'));
      denied();
      return;
    }
    if (entry.category) {
      shopFeedback.textContent = '';
      category = entry.category; cursor = 0; paintShop(); return;
    }
    purchase(entry.id,true);
  }
  function backToCategories() {
    if (!category) return;
    shopFeedback.textContent = '';
    cursor = category - 1;
    category = 0;
    paintShop();
  }

  function keydown(event) {
    const {code,repeat} = event;
    const digit = /^(?:Digit|Numpad)([0-9])$/.exec(code);
    if (code === 'KeyB') {
      if (!repeat) open() ? closeShop() : openShop();
    } else if (code === 'KeyO') {
      if (!repeat) openShop(8);
    } else if (code === 'Comma' || code === 'Period') {
      if (!repeat) purchase(code === 'Comma' ? 'primammo' : 'secammo',false);
    } else if (code === 'F1' || code === 'F2') {
      if (!repeat) {
        closeShop();
        purchase(code === 'F1' ? 'autobuy' : 'rebuy',true);
      }
    } else if (!open()) return false;
    else if (digit) {
      if (repeat) return true;
      if (digit[1] === '0') closeShop();
      else {
        const index = buttons.findIndex(button => button.item.key === Number(digit[1]));
        if (index >= 0) {
          cursor = index;
          shopCursor();
          choose(buttons[index].item,true);
        }
      }
    } else if (code === 'ArrowUp' || code === 'ArrowDown') {
      cursor = (cursor + buttons.length + (code === 'ArrowUp' ? -1 : 1)) % buttons.length;
      buttons[cursor]?.focus({preventScroll:true});
      shopCursor();
    } else if (code === 'ArrowLeft' || code === 'Backspace' || (code === 'Escape' && category)) {
      if (!repeat) backToCategories();
    } else if (code === 'Escape') {
      if (!repeat) closeShop();
    } else if (code === 'ArrowRight') {
      if (!repeat && buttons[cursor]?.item.category) choose(buttons[cursor].item);
    } else if (['Enter','NumpadEnter','Space'].includes(code)) {
      if (repeat) return true;
      const action = event.target?.closest?.('.cp-shop-actions button');
      if (action) action.click();
      else if (code !== 'Space') choose(buttons[cursor]?.item);
    } else return false;
    return true;
  }
  return {element:shop, get open() { return open(); }, show:openShop, close:closeShop, update, keydown};
}
