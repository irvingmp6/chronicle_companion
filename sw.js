/* Versioned offline companion shell and local original item artwork. */
'use strict';
const CACHE_NAME = 'field-companion-v6-crossed-swords';
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./skillcraft-reference.js",
  "./app.js",
  "./market.js",
  "./assets/pipwick.png",
  "./assets/skillcraft/art/shop_items/instant-oatmeal_v1.png",
  "./water.js",
  "./companion.js",
  "./manifest.json",
  "./assets/icons/app-icon-192.png",
  "./assets/icons/app-icon-512.png",
  "./assets/icons/app-icon-180.png",
  "./assets/icons/app-icon-32.png",
  "./assets/icons/ale.png",
  "./assets/icons/black_coffee.png",
  "./assets/icons/black_tea.png",
  "./assets/icons/candy.png",
  "./assets/icons/diamond.png",
  "./assets/icons/elixir_of_boost.png",
  "./assets/icons/flavored_water.png",
  "./assets/icons/fountain_of_youth_potion.png",
  "./assets/icons/fruit_juice.png",
  "./assets/icons/genie_lamp.png",
  "./assets/icons/gold_coins.png",
  "./assets/icons/green_tea.png",
  "./assets/icons/herbal_tea.png",
  "./assets/icons/inventory.png",
  "./assets/icons/journal.png",
  "./assets/icons/large_pastry.png",
  "./assets/icons/milk.png",
  "./assets/icons/mystery_box.png",
  "./assets/icons/posset.png",
  "./assets/icons/small_pastry.png",
  "./assets/icons/sparkling_water.png",
  "./assets/icons/strong_health_potion.png",
  "./assets/icons/sweet_beverage.png",
  "./assets/icons/sweet_fizzy_beverage.png",
  "./assets/icons/time.png",
  "./assets/icons/unhealthy_meal.png",
  "./assets/icons/weak_health_potion.png",
  "./assets/skillcraft/art/alchemy/dragon_blood_v1.png",
  "./assets/skillcraft/art/alchemy/dragon_milk_v1.png",
  "./assets/skillcraft/art/alchemy/moon_mint_tea_v1.png",
  "./assets/skillcraft/art/alchemy/moonwater_v1.png",
  "./assets/skillcraft/art/alchemy/oolong_tea_v1.png",
  "./assets/skillcraft/art/alchemy/pour_over_coffee_v1.png",
  "./assets/skillcraft/art/alchemy/royal_milk_tea_v1.png",
  "./assets/skillcraft/art/alchemy/sweet_moon_mint_tea_v1.png",
  "./assets/skillcraft/art/alchemy/sweet_royal_milk_tea_v1.png",
  "./assets/skillcraft/art/genie/heart-loss-v1.png",
  "./assets/skillcraft/art/genie/wish-granted-v1.png",
  "./assets/skillcraft/art/items/apple-pie.png",
  "./assets/skillcraft/art/items/coffee.png",
  "./assets/skillcraft/art/items/cracked-genie-lamp-v1.png",
  "./assets/skillcraft/art/items/genie-lamp-v1.png",
  "./assets/skillcraft/art/items/healing-potion.png",
  "./assets/skillcraft/art/items/hourglass-v1.png",
  "./assets/skillcraft/art/items/lemonade.png",
  "./assets/skillcraft/art/items/tea.png",
  "./assets/skillcraft/art/shop_items/apple_v1.png",
  "./assets/skillcraft/art/shop_items/banana_v1.png",
  "./assets/skillcraft/art/shop_items/black-coffee_v1.png",
  "./assets/skillcraft/art/shop_items/blackberries_v1.png",
  "./assets/skillcraft/art/shop_items/blueberries_v1.png",
  "./assets/skillcraft/art/shop_items/bread-roll_v1.png",
  "./assets/skillcraft/art/shop_items/brownie_v1.png",
  "./assets/skillcraft/art/shop_items/burrito_v1.png",
  "./assets/skillcraft/art/shop_items/candy_v1.png",
  "./assets/skillcraft/art/shop_items/cantaloupe_v1.png",
  "./assets/skillcraft/art/shop_items/cereal_v1.png",
  "./assets/skillcraft/art/shop_items/cheeseburger_v1.png",
  "./assets/skillcraft/art/shop_items/cherries_v1.png",
  "./assets/skillcraft/art/shop_items/chips_v1.png",
  "./assets/skillcraft/art/shop_items/chocolate-chip-cookie_v1.png",
  "./assets/skillcraft/art/shop_items/chocolate_v1.png",
  "./assets/skillcraft/art/shop_items/cinnamon-roll_v1.png",
  "./assets/skillcraft/art/shop_items/croissant_v1.png",
  "./assets/skillcraft/art/shop_items/dragonhop-ipa_v1.png",
  "./assets/skillcraft/art/shop_items/elven-white_v1.png",
  "./assets/skillcraft/art/shop_items/energy-drink_v1.png",
  "./assets/skillcraft/art/shop_items/espresso_v1.png",
  "./assets/skillcraft/art/shop_items/frappe_v1.png",
  "./assets/skillcraft/art/shop_items/fries_v1.png",
  "./assets/skillcraft/art/shop_items/fruit-smoothie_v1.png",
  "./assets/skillcraft/art/shop_items/glazed-doughnut_v1.png",
  "./assets/skillcraft/art/shop_items/grapes_v1.png",
  "./assets/skillcraft/art/shop_items/gum_v1.png",
  "./assets/skillcraft/art/shop_items/hedgeknights-lager_v1.png",
  "./assets/skillcraft/art/shop_items/hot-chocolate_v1.png",
  "./assets/skillcraft/art/shop_items/hot-tea_v1.png",
  "./assets/skillcraft/art/shop_items/ice-cream_v1.png",
  "./assets/skillcraft/art/shop_items/iced-coffee_v1.png",
  "./assets/skillcraft/art/shop_items/iced-tea_v1.png",
  "./assets/skillcraft/art/shop_items/kings-crimson_v1.png",
  "./assets/skillcraft/art/shop_items/kiwi_v1.png",
  "./assets/skillcraft/art/shop_items/large-pizza_v1.png",
  "./assets/skillcraft/art/shop_items/latte_v1.png",
  "./assets/skillcraft/art/shop_items/mandarin_v1.png",
  "./assets/skillcraft/art/shop_items/mango_v1.png",
  "./assets/skillcraft/art/shop_items/max-health-potion_v1.png",
  "./assets/skillcraft/art/shop_items/max-hydration-potion_v1.png",
  "./assets/skillcraft/art/shop_items/milkshake_v1.png",
  "./assets/skillcraft/art/shop_items/mixed-nuts_v1.png",
  "./assets/skillcraft/art/shop_items/muffin_v1.png",
  "./assets/skillcraft/art/shop_items/orange_v1.png",
  "./assets/skillcraft/art/shop_items/packaged-cookies_v1.png",
  "./assets/skillcraft/art/shop_items/peach_v1.png",
  "./assets/skillcraft/art/shop_items/pear_v1.png",
  "./assets/skillcraft/art/shop_items/peasants-pilsner_v1.png",
  "./assets/skillcraft/art/shop_items/pineapple_v1.png",
  "./assets/skillcraft/art/shop_items/plum_v1.png",
  "./assets/skillcraft/art/shop_items/pop-tarts_v1.png",
  "./assets/skillcraft/art/shop_items/ramen_v1.png",
  "./assets/skillcraft/art/shop_items/slice-of-cake_v1.png",
  "./assets/skillcraft/art/shop_items/soda_v1.png",
  "./assets/skillcraft/art/shop_items/spaghetti_v1.png",
  "./assets/skillcraft/art/shop_items/sports-drink_v1.png",
  "./assets/skillcraft/art/shop_items/squires-buzzless-brew_v1.png",
  "./assets/skillcraft/art/shop_items/steak-dinner_v1.png",
  "./assets/skillcraft/art/shop_items/strawberries_v1.png",
  "./assets/skillcraft/art/shop_items/street-taco_v1.png",
  "./assets/skillcraft/art/shop_items/sushi-roll_v1.png",
  "./assets/skillcraft/art/shop_items/the-jesters-folly_v1.png",
  "./assets/skillcraft/art/shop_items/watermelon_v1.png",
  "./assets/skillcraft/art/shop_items/wyrmwood-stout_v1.png"
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    await cache.addAll(APP_SHELL.slice(0, 15));
    // Art is optional; limit concurrent requests on mobile connections.
    let index = 15;
    await Promise.all(Array.from({length: 6}, async () => {
      while (index < APP_SHELL.length) {
        const path = APP_SHELL[index++];
        try { await cache.add(path); } catch { /* App remains usable with fallback icons. */ }
      }
    }));
  }));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('field-companion-') && key !== CACHE_NAME)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(event.request);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response.ok && response.type === 'basic') await cache.put(event.request, response.clone());
      return response;
    } catch { return new Response('Offline: open the companion online once to prepare it.', {status: 503}); }
  }));
});
