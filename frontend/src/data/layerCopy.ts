export interface SimpleLayerCopy {
  title: string;
  summary: string;
  funFact: string;
  legendSimpleLow: string;
  legendSimpleHigh: string;
  chartLabel: string;
}

export const SIMPLE_LAYER_COPY: Record<string, SimpleLayerCopy> = {
  gistemp_surface_temp_anomaly: {
    title: "Earth’s Temperature Fever",
    summary: "Shows where our planet is warmer or cooler than usual right now!",
    funFact: "The Arctic north is warming nearly three times faster than Earth’s average!",
    legendSimpleLow: "Much Cooler",
    legendSimpleHigh: "Much Warmer",
    chartLabel: "How Earth's temperature changed over time",
  },
  ndvi_modis: {
    title: "Green Forests & Plants",
    summary: "Spots lush tropical rainforests, grasslands, farms, and dry deserts from space.",
    funFact: "Every spring, millions of square miles of leaves wake up and turn northern continents green!",
    legendSimpleLow: "Bare Sand / Ice",
    legendSimpleHigh: "Thick Jungle",
    chartLabel: "Local plant moisture & growing conditions",
  },
  evi_modis: {
    title: "Deep Jungle Health",
    summary: "Peeks inside super-thick rainforests like the Amazon where normal plant maps max out.",
    funFact: "The Amazon rainforest creates its own rain clouds just from millions of leaves breathing out water!",
    legendSimpleLow: "Dry Ground",
    legendSimpleHigh: "Dense Forest",
    chartLabel: "Forest growing conditions nearby",
  },
  land_cover_igbp: {
    title: "Earth’s Land Neighborhoods",
    summary: "Colors every corner of land by forests, savannas, farms, deserts, or cities.",
    funFact: "About one-third of all land on Earth is used for farms and pastures to grow food!",
    legendSimpleLow: "Forests & Farms",
    legendSimpleHigh: "Cities & Deserts",
    chartLabel: "Land cover view",
  },
  land_surface_temp: {
    title: "Hot Sand & Cool Forest Ground",
    summary: "Shows how scorching hot desert ground or cool forest soil gets in the afternoon sun.",
    funFact: "Dark desert rocks in Iran and Death Valley can bake hotter than 65°C (150°F) in sunlight!",
    legendSimpleLow: "Freezing Ground",
    legendSimpleHigh: "Scorching Ground",
    chartLabel: "Air warmth nearby over time",
  },
  soil_moisture_smap: {
    title: "Thirsty vs Soaked Soil",
    summary: "Uses space radar to peek underground and see whether dirt is rainy-wet or bone-dry.",
    funFact: "Wet soil helps seeds sprout and keeps wildfires from spreading across dry grass!",
    legendSimpleLow: "Bone Dry Soil",
    legendSimpleHigh: "Rain-Soaked",
    chartLabel: "Ground wetness nearby",
  },
  atmospheric_co2: {
    title: "Earth’s Heat Blanket (CO₂)",
    summary: "Tracks carbon dioxide floating high in the sky — our planet’s invisible heat-trapping blanket.",
    funFact: "Earth breathes! Global CO₂ drops a bit each summer as Northern Hemisphere trees grow new leaves.",
    legendSimpleLow: "Lower CO₂",
    legendSimpleHigh: "Higher CO₂ Peak",
    chartLabel: "CO₂ building up in the sky since 1979",
  },
  atmospheric_methane: {
    title: "Super-Warming Gas (Methane)",
    summary: "Shows methane rising from tropical wetlands, melting frozen ground, cows, and fuel leaks.",
    funFact: "Methane doesn't stay in the sky as long as CO₂, so stopping methane leaks cools Earth fast!",
    legendSimpleLow: "Lower Methane",
    legendSimpleHigh: "Methane Hotspot",
    chartLabel: "Global methane rise since 1983",
  },
  aerosol_optical_depth: {
    title: "Flying Dust, Smoke & Haze",
    summary: "Watch giant Sahara sand clouds and wildfire smoke blow right across whole oceans!",
    funFact: "Dust blown from Africa’s Sahara Desert travels all the way across the Atlantic to fertilize the Amazon!",
    legendSimpleLow: "Crystal Clear Air",
    legendSimpleHigh: "Thick Dust / Smoke",
    chartLabel: "Global sky haze map",
  },
  atmospheric_ozone: {
    title: "Earth’s UV Sunscreen (Ozone)",
    summary: "Tracks the invisible sky shield that blocks sunburn rays — watch the polar hole open each spring.",
    funFact: "When the world teamed up to ban spray-can chemicals in 1987, Earth’s ozone shield started healing!",
    legendSimpleLow: "Thin Shield (Hole)",
    legendSimpleHigh: "Thick Ozone Shield",
    chartLabel: "Global sky shield view",
  },
  tropospheric_no2: {
    title: "City & Ship Exhaust Trails",
    summary: "Highlights busy megacities, highways, factories, and ocean cargo ships from orbit!",
    funFact: "You can literally spot major ocean shipping highways across the Indian Ocean in satellite gas maps!",
    legendSimpleLow: "Clean Air",
    legendSimpleHigh: "Busy Exhaust Trail",
    chartLabel: "Daily city & ship pollution map",
  },
  atmospheric_co: {
    title: "Wildfire Smoke Swirls (CO)",
    summary: "Follows carbon monoxide drifting thousands of miles from big forest fires and cities.",
    funFact: "Big wildfire plumes can circle almost halfway around the globe in less than two weeks!",
    legendSimpleLow: "Clean Background",
    legendSimpleHigh: "Fire / Plume Trail",
    chartLabel: "Swirling wildfire smoke gas map",
  },
  nitrous_oxide_gml: {
    title: "Soil & Ocean Trace Gas (N₂O)",
    summary: "Measures another long-lasting greenhouse gas collected by clean-air ocean stations.",
    funFact: "N₂O stays up in Earth’s atmosphere for more than 100 years!",
    legendSimpleLow: "Earlier Years",
    legendSimpleHigh: "Recent Peak",
    chartLabel: "N₂O measured in clean ocean air",
  },
  gpcp_precipitation: {
    title: "Rainstorms & Monsoon Rivers",
    summary: "Maps where heavy rain belts drench jungles vs where sunny deserts stay dry.",
    funFact: "Warm air holds extra water like a giant sponge, making heavy rainstorms drop more rain!",
    legendSimpleLow: "Dry Desert",
    legendSimpleHigh: "Heavy Monsoon",
    chartLabel: "Raininess nearby over time",
  },
  ocean_sst_mur: {
    title: "Warm & Frozen Ocean Pools",
    summary: "See where warm tropical seas fuel big storms and icy polar waters hug the poles!",
    funFact: "Oceans absorb over 90% of Earth’s extra trapped heat — like a huge planetary battery!",
    legendSimpleLow: "Freezing Polar Sea",
    legendSimpleHigh: "Tropical Warm Pool",
    chartLabel: "Global ocean temperature map",
  },
  ocean_chlorophyll: {
    title: "Glowing Ocean Plankton Blooms",
    summary: "Swirls of microscopic green sea plants that feed fish, turtles, and whales!",
    funFact: "Tiny ocean phytoplankton make roughly half of the oxygen you breathe every day!",
    legendSimpleLow: "Clear Deep Blue",
    legendSimpleHigh: "Giant Green Bloom",
    chartLabel: "Satellite ocean life view",
  },
  surface_water_extent: {
    title: "Rivers, Lakes & Floods",
    summary: "Zooms in on glittering lakes, twisting rivers, and flooded wetlands around the world.",
    funFact: "Canada alone holds more than half of all the natural freshwater lakes on the entire planet!",
    legendSimpleLow: "Open Deep Water",
    legendSimpleHigh: "Wetland Margin",
    chartLabel: "Water mask from Landsat & Sentinel-2",
  },
  arctic_sea_ice: {
    title: "Floating Polar Sea Ice",
    summary: "Tracks the white frozen ocean lid over the North and South Poles as it grows and shrinks!",
    funFact: "Bright white sea ice bounces sunlight back into space like a giant mirror to keep Earth cool!",
    legendSimpleLow: "Melting Ice Edge",
    legendSimpleHigh: "Solid Frozen Ice",
    chartLabel: "Polar sea ice size over time",
  },
  snow_cover_modis: {
    title: "Winter Snow Blanket",
    summary: "Watches bright white snow sweep south across whole continents every winter!",
    funFact: "When winter snow melts early, darker ground underneath soaks up extra sunshine!",
    legendSimpleLow: "Light Snow",
    legendSimpleHigh: "100% Snow Covered",
    chartLabel: "Snowfall nearby over time",
  },
  hansen_forest_loss_gee: {
    title: "Zoomed-In Forest Changes",
    summary: "Needs a special free Google Earth Engine key to zoom down to individual trees (30 m).",
    funFact: "Scientists watch every single tree-clearing or new forest patch year by year from Landsat satellites!",
    legendSimpleLow: "Healthy Forest",
    legendSimpleHigh: "Recent Clearing",
    chartLabel: "Google Earth Engine connector",
  },
  era5_soil_water_cds: {
    title: "Deep Underground Soil Water",
    summary: "Connects with a free Copernicus account for worldwide historical water maps.",
    funFact: "Weather supercomputers replay Earth’s storms and soil moisture all the way back to 1950!",
    legendSimpleLow: "Dry Ground",
    legendSimpleHigh: "Wet Soil",
    chartLabel: "Copernicus Climate Store connector",
  },
};

export interface SimplePaleoCopy {
  title: string;
  age: string;
  story: string;
  tempNote: string;
  seaNote: string;
  bullets: string[];
}

export const SIMPLE_PALEO_COPY: Record<string, SimplePaleoCopy> = {
  mid_holocene: {
    title: "When the Sahara Was Green!",
    age: "~6,000 years ago",
    story:
      "Because Earth’s tilt was slightly different, summer rains poured deep into Africa — turning the sandy Sahara Desert into green savannas with giant lakes, hippos, and crocodiles!",
    tempNote: "Almost like modern pre-industrial Earth, just warmer northern summers!",
    seaNote: "Oceans were basically where they are today!",
    bullets: [
      "Ancient Lake Mega-Chad was bigger than Germany!",
      "People painted giraffes and swimmers on desert cave walls that are dry sand today.",
    ],
  },
  lgm: {
    title: "The Giant Ice Age!",
    age: "~21,000 years ago",
    story:
      "Miles-thick walls of ice buried Canada, New York, and northern Europe! So much water froze into glaciers that oceans dropped 125 meters — letting animals walk across dry land bridges!",
    tempNote: "Brrr! About 6°C colder worldwide than today!",
    seaNote: "Oceans way lower — you could walk from Asia right into Alaska!",
    bullets: [
      "Woolly mammoths and saber-toothed cats roamed icy grasslands.",
      "Ice over Chicago and Stockholm was taller than 5 Empire State Buildings stacked up!",
    ],
  },
  last_interglacial: {
    title: "Hippos in London Warm Spell",
    age: "~125,000 years ago",
    story:
      "Between two huge ice ages, Earth warmed up slightly — Greenland melted back and oceans stood higher than modern beaches!",
    tempNote: "Warm natural pause between giant ice ages.",
    seaNote: "Beaches underwater (~6–9 meters higher seas)!",
    bullets: [
      "Fossil bones show hippopotamuses splashed in rivers right where London is today!",
      "Coral reefs grew miles inland from modern coastlines.",
    ],
  },
  mid_pliocene: {
    title: "Warm Polar Forests World",
    age: "~3.2 Million years ago",
    story:
      "The last time Earth’s sky had about 400 ppm of CO₂ (like today!), lush evergreen trees grew along the Arctic Ocean and Greenland barely had any ice!",
    tempNote: "About +3°C warmer than pre-industrial Earth!",
    seaNote: "Oceans ~20 meters higher across Florida & coastlines!",
    bullets: [
      "Prehistoric camels actually lived in Canada’s High Arctic forests!",
      "Scientists study this era as a preview of what high CO₂ does to coastlines over centuries.",
    ],
  },
  early_eocene: {
    title: "Palm Trees at the Poles!",
    age: "~52 Million years ago",
    story:
      "Zero ice caps anywhere on the planet! Warm tropical jungles stretched across continents, while lush green forests covered sunny Antarctica and Alaska!",
    tempNote: "Sizzling hot! Zero snow at either pole!",
    seaNote: "No polar ice caps, so oceans were ~70 meters higher!",
    bullets: [
      "Ancient relatives of alligators and palm trees lived near the North Pole!",
      "India was still an island speeding north toward Asia!",
    ],
  },
  petm: {
    title: "Mystery Carbon Heat Spike",
    age: "~56 Million years ago",
    story:
      "A giant natural burst of greenhouse gas warmed Earth dramatically for 150,000 years, shrinking early mammals to tiny sizes while turtles swam near the Arctic!",
    tempNote: "Super-hot fever spike! Oceans felt like bathwater!",
    seaNote: "No polar glaciers; flooded coastal plains!",
    bullets: [
      "Ancient horse ancestors shrunk to the size of a house cat during the heat!",
      "Deep ocean mud turned white and chalky from acidic waters.",
    ],
  },
  late_cretaceous: {
    title: "Age of Dinosaurs & Shallow Seas!",
    age: "~90 Million years ago",
    story:
      "Tyrannosaurs and giant marine mosasaurs ruled Earth! A huge warm shallow sea split North America down the middle, and Antarctica was covered in cool green forests!",
    tempNote: "Dinosaurs loved a hot, ice-free greenhouse world!",
    seaNote: "Shallow warm seas flooded half of North America & Europe!",
    bullets: [
      "South America and Africa had only just split apart — leaving a narrow baby Atlantic Ocean!",
      "Kansas wasn't dry prairie — it was at the bottom of a giant dinosaur-filled ocean!",
    ],
  },
};

export const SIMPLE_CATEGORY_LABELS: Record<string, string> = {
  all: "Everything",
  vegetation_and_land: "Forests & Land",
  atmosphere: "Sky & Gases",
  oceans_and_water: "Oceans & Rain",
  ice_and_cryosphere: "Ice & Snow",
  global_climate: "Planet Heat",
};
