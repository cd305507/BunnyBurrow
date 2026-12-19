import * as THREE from 'three';
import { VillageProjectId } from './types';

export type BuildingActivityKind =
  | 'slide'
  | 'swing'
  | 'bounce'
  | 'carousel'
  | 'disco'
  | 'cafe_sip'
  | 'pie_juggle'
  | 'butterfly_twirl'
  | 'wish_toss'
  | 'lantern_parade'
  | 'royal_strut'
  | 'band_jam'
  | 'captain_steer'
  | 'ducky_bounce'
  | 'cider_stomp'
  | 'ufo_float';

export interface ProjectLevelUpgradeEntry {
  level: number;
  title: string;
  teaser: string;
  activityName: string;
  activityKind: BuildingActivityKind;
  interactBonusMsg: string;
}

type RawTierTuple = [
  title: string,
  teaser: string,
  activityName: string,
  activityKind: BuildingActivityKind,
  interactBonusMsg: string,
];

const EXTRA_TIER_DATA: Record<VillageProjectId, RawTierTuple[]> = {
  bunny_playground: [
    ['Fluffy Marshmallow Trampoline', 'Adds a squishy pastel marshmallow bounce pad!', 'Marshmallow Bounce', 'bounce', 'Boing! Your bunny skyrocketed off the marshmallow pad!'],
    ['Cotton-Candy Carousel', 'Adds a spinning pastel cotton-candy mini-carousel!', 'Carousel Ride', 'carousel', 'Wheee! Spinning round and round on cotton-candy clouds!'],
    ['Bubble-Popping Flamingo Arch', 'Adds bubbly neon rings pulsing around the deck!', 'Bubble Disco', 'disco', 'Pop pop pop! Your bunny danced through rainbow bubbles!'],
    ['Giant Stacking Carrot Plushies', 'Adds towering adorable carrot plushies to boop!', 'Carrot Plush Hop', 'bounce', 'Squish! Your bunny bounced off the giant carrot plushies!'],
    ['Confetti Cannon Towers', 'Adds twin festive confetti towers flanking the slide!', 'Confetti Party', 'disco', 'POOF! Twin confetti towers showered your bunny in sparkles!'],
    ['Rainbow Rubber-Ducky Seesaw', 'Adds a silly bobbing rubber-ducky crown above the seesaw!', 'Ducky Swing', 'swing', 'Squeak-wheee! Swinging high with the rainbow ducky!'],
    ['Floating Cloud-Hopper Ring', 'Adds a hovering sky-ring of puffy clouds overhead!', 'Cloud Float', 'ufo_float', 'Whoa! Your bunny floated gently through puffy clouds!'],
    ['Giant Gummy-Bear Band', 'Adds colorful musical totems jamming by the playground!', 'Gummy Jam', 'band_jam', 'Boom-bop! Your bunny jammed with the gummy band!'],
    ['Pastel Ferris-Wheel Halo', 'Adds a giant spinning pastel Ferris ring overhead!', 'Ferris Spin', 'carousel', 'Round and round! Best view of Cloverfield from up here!'],
    ['Neon Bunny-Ear Archway', 'Adds glowing twin neon bunny ears framing the park!', 'Neon Bunny Boogie', 'disco', 'Glow-tastic! Your bunny boogied under giant neon ears!'],
    ['Anti-Gravity Cheese-Moon Pad', 'Adds a levitating golden cheese-moon bounce sphere!', 'Moon-Bounce', 'ufo_float', 'Zero-G boing! Your bunny floated in cheese-moon gravity!'],
    ['Triple-Scoop Ice-Cream Spire', 'Adds a ridiculous 3-scoop pastel ice-cream tower!', 'Scoop Hop', 'bounce', 'Yum-boing! Bouncing higher than a triple-scoop sundae!'],
    ['Orbiting Toy-Train Skyway', 'Adds a miniature colorful bunny train orbiting overhead!', 'Sky-Train Spin', 'carousel', 'Choo-choo! Racing alongside the floating toy train!'],
    ['Royal Plushie Castle Crown', 'Adds a plushie velvet crown perched above the slide!', 'Royal Play-Strut', 'royal_strut', 'All hail the Monarch of Recess!'],
    ['Ultimate Rainbow Theme-Park Dome', 'Crowns the playground with a glowing rainbow sky-dome & party blimps!', 'Grand Theme-Park Flight', 'ufo_float', 'MAXIMUM PLAYTIME! Levitating inside the Rainbow Theme-Park Dome!'],
  ],
  bakery_patio: [
    ['Croissant Chandelier', 'Hangs a spinning golden croissant chandelier under the pergola!', 'Warm Cocoa Sip', 'cafe_sip', 'Mmm! Sipping hot cocoa beneath spinning golden croissants!'],
    ['Giant Macaron Tower', 'Stacks a tall pastel rainbow macaron spire beside the patio!', 'Macaron Juggle', 'pie_juggle', 'Toss & catch! Your bunny juggled giant pastel macarons!'],
    ['Cinnamon-Roll Merry-Go-Round', 'Adds a swirling frosted cinnamon-roll carousel ring!', 'Cinnamon Spin', 'carousel', 'Swirly sweet! Spinning on the cinnamon-roll merry-go-round!'],
    ['Hovering Teacup Express', 'Orbits adorable floating teacups around the pergola!', 'Teacup Waltz', 'carousel', 'Pinkies up! Twirling with the Hovering Teacup Express!'],
    ['Rainbow Sprinkles Disco Ball', 'Drops a frosted sprinkle disco ball over the café deck!', 'Sprinkle Boogie', 'disco', 'Sweet groove! Dancing under falling rainbow sprinkles!'],
    ['Giant Frosted Cupcake Spire', 'Adds a colossal cherry-topped cupcake tower to bounce by!', 'Cupcake Bounce', 'bounce', 'Boing! Bouncing beside the mega cherry cupcake!'],
    ['Orbiting Pretzel Halos', 'Spins golden salted pretzel halos above the bakery!', 'Pretzel Toss', 'pie_juggle', 'Crunch-toss! Catching warm golden pretzels midair!'],
    ['Marshmallow-Cocoa Hot Tub', 'Adds a bubbling steaming cocoa cauldron with marshmallow puffs!', 'Cocoa Cozy Dip', 'cafe_sip', 'Aaaah! Warming your paws by the marshmallow cocoa tub!'],
    ['Waffle-Cone Flagpoles', 'Plants tall crispy waffle-cone flagpoles with berry pennants!', 'Pastry Parade', 'lantern_parade', 'Marching proudly past fluttering waffle-cone flags!'],
    ['Neon "BUN-APPÉTIT" Rainbow Arch', 'Frames the entire café in a glowing neon berry-cream arch!', 'Café Night-Groove', 'disco', 'Bon bun-appétit! Disco vibes at Hazel’s Patio!'],
    ['Floating Pancake Carousel', 'Orbits butter-topped pancake stacks high above the tables!', 'Pancake Spin', 'carousel', 'Syrup swirl! Riding the Floating Pancake Carousel!'],
    ['Giant Berry-Tart Ferris Ring', 'Spins a jewel-bright berry tart Ferris wheel overhead!', 'Tart Juggle', 'pie_juggle', 'Ta-da! Balancing three fresh berry tarts on your ears!'],
    ['Golden Whisk Trophy Spire', 'Raises a gleaming golden baker’s whisk monument!', 'Master Baker Strut', 'royal_strut', 'Bow down to the Valley’s Top Bunny Pastry Chef!'],
    ['Anti-Gravity Muffin Shower', 'Beams hovering blueberry muffins upward in glowing rays!', 'Zero-G Muffin Float', 'ufo_float', 'Floating weightlessly among warm blueberry muffins!'],
    ['Intergalactic Pastry Palace', 'Crowned by a colossal twin-ring cosmic pie-saucer & sprinkle aurora!', 'Cosmic Pie Beam', 'ufo_float', 'LEVEL 20 PATISSERIE! Beamed up by the Grand Pastry Palace!'],
  ],
  butterfly_garden: [
    ['Giant Tulip Trampoline', 'Sprouts bouncy oversized pastel tulips around the ring!', 'Tulip Bounce', 'bounce', 'Sproing! Bouncing from one giant soft tulip to the next!'],
    ['Prism-Wing Windmills', 'Adds spinning rainbow butterfly-wing pinwheels!', 'Butterfly Ballet', 'butterfly_twirl', 'Graceful spin! Butterflies swooped into a spiral around you!'],
    ['Fairy-Tea Mushroom Ring', 'Arranges cute polka-dot tea-party stools in the petals!', 'Garden Tea Sip', 'cafe_sip', 'Sip sip! Sharing nectar tea with friendly monarchs!'],
    ['Orbiting Bumblebee Plushies', 'Sends chubby fuzzy bumblebee plushies buzzing overhead!', 'Bumblebee Carousel', 'carousel', 'Bzzz-wheee! Orbiting with chubby golden bumblebees!'],
    ['Neon Petal Disco Orb', 'Suspends a glowing crystalline flower disco orb!', 'Petal Disco', 'disco', 'Shimmer & groove! Rainbow petals flashed to the beat!'],
    ['Giant Nectar Crystal Chalice', 'Raises a sparkling turquoise nectar fountain centerpiece!', 'Nectar Wish', 'wish_toss', 'Splash of starlight! Tossed a nectar pearl for good luck!'],
    ['Rainbow Dewdrop Archways', 'Weaves glowing crystal dewdrop arches over the trellises!', 'Dewdrop Parade', 'lantern_parade', 'Prancing beneath sparkling rainbow dewdrop arches!'],
    ['Floating Lotus Sky-Pads', 'Levitates glowing pink lotus pads high above the garden!', 'Lotus Levitation', 'ufo_float', 'Zen bunny! Floating smoothly on a hovering pink lotus!'],
    ['Giant Hummingbird Weathervane', 'Mounts a spinning jewel-emerald hummingbird spire!', 'Wing-Flutter Twirl', 'butterfly_twirl', 'Zoom-twirl! Spinning as fast as emerald hummingbird wings!'],
    ['Jewel-Wing Carousel', 'Spins a majestic carousel of crystal butterfly wings!', 'Crystal Wing Ride', 'carousel', 'Dazzling! Riding the Jewel-Wing Butterfly Carousel!'],
    ['Sparkling Pollen Fountain', 'Sprays shimmering golden pollen rings into the breeze!', 'Pollen Boogie', 'disco', 'Sparkle-dance! Golden pollen swirled around your ears!'],
    ['Twin Butterfly-Ear Towers', 'Erects sculpted floral towers shaped like royal bunny ears!', 'Garden Royalty Strut', 'royal_strut', 'So regal! Strolling like Royalty of the Conservatory!'],
    ['Prism Halo Orrery', 'Orbits giant rainbow prism crystals around the dome!', 'Prism Sky-Float', 'ufo_float', 'Whoa! Floating inside spinning rainbow crystal halos!'],
    ['Aurora Blossom Canopy', 'Weaves a glowing floating canopy of starry cherry blossoms!', 'Aurora Ballet', 'butterfly_twirl', 'Pure magic! Twirling beneath drifting aurora petals!'],
    ['Empress Butterfly Cathedral', 'Crowned with a colossal shimmering crystal butterfly & twin rainbows!', 'Empress Ascension', 'ufo_float', 'LEVEL 20 SANCTUARY! Ascending on crystal monarch wings!'],
  ],
  wishing_fountain: [
    ['Lucky Four-Leaf Clover Arch', 'Frames the well in an oversized glowing emerald clover arch!', 'Clover Wish Toss', 'wish_toss', 'Clink-sparkle! Your lucky clover coin echoed with magic!'],
    ['Rainbow Coin-Spinner Halo', 'Spins gleaming giant gold wish-coins overhead!', 'Lucky Coin Dance', 'disco', 'Cha-ching! Dancing beneath spinning golden wish-coins!'],
    ['Floating Crystal Frog Quartet', 'Adds 4 cute glowing crystal frogs hopping around the rim!', 'Crystal Frog Hop', 'bounce', 'Ribbit-boing! Hopping in sync with the crystal frogs!'],
    ['Starlight Bubble Cascade', 'Launches iridescent floating wish-bubbles into the sky!', 'Bubble Wish Toss', 'wish_toss', 'Pop! Every bubble carried a bunny wish into the clouds!'],
    ['Wishing-Star Carousel', 'Orbits glowing golden wishing stars around the spire!', 'Star-Ring Spin', 'carousel', 'Wheee! Hitching a ride on the Wishing-Star Carousel!'],
    ['Giant Gold-Coin Trophy Stack', 'Piles gleaming giant lucky coins into a towering stack!', 'Lucky Sovereign Strut', 'royal_strut', 'Strutting proudly beside the mountain of lucky gold!'],
    ['Neon Comet Pinwheels', 'Mounts twin blazing cyan-and-pink comet pinwheels!', 'Comet Groove', 'disco', 'Whoosh! Boogying under neon comet pinwheels!'],
    ['Anti-Gravity Wish Pedestal', 'Opens a shimmering turquoise levitation beam above the well!', 'Wish-Beam Levitation', 'ufo_float', 'Whoa! Weightlessly floating in the starlight wish-beam!'],
    ['Twin Rainbow Water-Spouts', 'Arcs dual crystalline rainbow jets high over the plaza!', 'Rainbow Wish Toss', 'wish_toss', 'Splash of luck! Tossing wishes across twin rainbow arcs!'],
    ['Orbiting Crescent-Moon Gondolas', 'Orbits glowing golden crescent moons around the well!', 'Moon-Boat Spin', 'carousel', 'Dreamy! Sailing around on glowing crescent moons!'],
    ['Prism-Diamond Lighthouse Crown', 'Crowns the spire with a dazzling rotating diamond beacon!', 'Diamond Disco', 'disco', 'Sparkle-tastic! Shining brighter than the whole valley!'],
    ['Golden-Clover Sky-Ring', 'Suspends an enormous spinning lucky clover halo overhead!', 'Clover Sky-Float', 'ufo_float', 'Floating right up through the giant golden clover halo!'],
    ['Celestial Bunny Guardian Statues', 'Adds winged golden bunny guardians watching over wishes!', 'Guardian Pose', 'royal_strut', 'Striking a heroic pose with the Golden Bunny Guardians!'],
    ['Supernova Wishing-Well Halo', 'Ignites swirling twin star-rings pulsing with cosmic gold!', 'Supernova Float', 'ufo_float', 'Cosmic luck! Levitating inside the Supernova Wish Halo!'],
    ['Infinite Carrot-Galaxy Fountain', 'Transforms the well into a towering cosmic golden-carrot galaxy!', 'Galaxy Wish Ascension', 'ufo_float', 'LEVEL 20 MIRACLE! Every wish in Cloverfield just came true!'],
  ],
  lantern_promenade: [
    ['Musical Wind-Chime Bells', 'Hangs golden harmonic chime bells from every archway!', 'Chime Jam', 'band_jam', 'Ding-dong-ding! Playing a cheerful melody on the chime bells!'],
    ['Floating Paper-Bunny Parade', 'Orbits glowing paper-lantern bunnies around the square!', 'Lantern Carousel', 'carousel', 'Hop-float! Parading with glowing paper-lantern bunnies!'],
    ['Neon Starburst Streetlamps', 'Lines the promenade with dazzling neon starburst lanterns!', 'Starburst Boogie', 'disco', 'Lights! Action! Dancing beneath neon starburst lamps!'],
    ['Giant Origami Crane Canopy', 'Suspends colorful folded paper cranes high overhead!', 'Origami Parade', 'lantern_parade', 'Prancing beneath a sky full of giant origami cranes!'],
    ['Rainbow Ribbon Maypoles', 'Adds twirling rainbow ribbon spires beside the gate!', 'Ribbon Spin', 'carousel', 'Twirl-wheee! Spinning with fluttering rainbow ribbons!'],
    ['Glowing Moon-Cake Towers', 'Stacks warm glowing festival moon-cakes on lacquered stands!', 'Festival Snack Sip', 'cafe_sip', 'Yum! Enjoying warm moon-cakes under the glowing lanterns!'],
    ['Confetti-Popper Lantern Posts', 'Arms every lantern post with celebratory confetti poppers!', 'Confetti Groove', 'disco', 'POP! Rainbow confetti rained across the entire promenade!'],
    ['Levitating Lotus Sky-Lanterns', 'Floats glowing pink lotus lanterns gently upward!', 'Sky-Lantern Float', 'ufo_float', 'Floating skyward alongside warm glowing lotus lanterns!'],
    ['Twin Golden Drum Gates', 'Adds festive taiko festival drums flanking the main arch!', 'Festival Drum Jam', 'band_jam', 'BOOM-BAP! Drumming up a valley-wide celebration!'],
    ['Rainbow-Arch Carnival Tunnel', 'Spans vibrant glowing rainbow arches down the avenue!', 'Carnival Parade', 'lantern_parade', 'Prancing down the dazzling Rainbow Carnival Tunnel!'],
    ['Orbiting Firework Comet Ring', 'Spins sparkling firework comets high over the plaza!', 'Comet Carousel', 'carousel', 'Fizz-zoom! Spinning beneath blazing firework comets!'],
    ['Royal Velvet Festival Flags', 'Raises grand gold-trimmed velvet festival banners!', 'Festival Marshal Strut', 'royal_strut', 'Leading the grand Cloverfield Festival like a true VIP!'],
    ['Giant Glowing Koi Windsocks', 'Flies giant colorful glowing koi windsocks above the arches!', 'Koi Banner Parade', 'lantern_parade', 'Whoosh! Dancing beneath giant glowing koi windsocks!'],
    ['Starlight Aurora Garland', 'Drapes shimmering starlight aurora ribbons across the sky!', 'Aurora Sky-Float', 'ufo_float', 'So dreamy! Floating beneath glowing aurora garlands!'],
    ['Grand Eternal Sky-Carnival', 'Crowns the village with spinning firework halos & twin sky-dragons!', 'Eternal Carnival Dance', 'disco', 'LEVEL 20 FESTIVAL! Cloverfield is glowing from horizon to horizon!'],
  ],
  burrow_makeover: [
    ['Golden Carrot-Fountain Lawn', 'Adds a gleaming golden mini-carrot fountain beside your door!', 'Lawn Wish Toss', 'wish_toss', 'Fancy! Tossing a lucky golden pebble into your front fountain!'],
    ['Plush Velvet Lounge Cushions', 'Sets out bouncy oversized royal cushions on the porch!', 'Cushion Bounce', 'bounce', 'Boing-poof! Bouncing joyfully on royal velvet cushions!'],
    ['Spinning Starlight Weathervane', 'Mounts a gleaming golden bunny weathervane above your burrow!', 'Porch Spin', 'carousel', 'Spinning beneath your custom golden bunny weathervane!'],
    ['Royal Trumpet Fanfare Pillars', 'Adds golden fanfare trumpet pillars announcing your arrival!', 'Fanfare Jam', 'band_jam', 'TA-DA! Royal trumpets played your personal theme song!'],
    ['Neon "VIP BUNNY" Archway', 'Lights up your burrow garden with a glowing neon VIP arch!', 'VIP Red-Carpet Boogie', 'disco', 'Flashbulbs popping! Boogying under your neon VIP arch!'],
    ['Giant Jewel-Studded Carrot Trophy', 'Displays a ridiculously huge jeweled carrot sculpture out front!', 'Trophy Strut', 'royal_strut', 'Admiring your absurdly magnificent Jeweled Carrot Trophy!'],
    ['Floating Teacup Butler Drone', 'Hovers a polite chrome teacup tray serving carrot tea!', 'Butler Tea Sip', 'cafe_sip', 'Cheers! Sipping carrot tea served by your hover-tray!'],
    ['Rainbow Topiary Bunny Choir', 'Adds a sculpted row of colorful singing topiary bunnies!', 'Topiary Choir Jam', 'band_jam', 'La-la-la! Jamming with your sculpted topiary bunny choir!'],
    ['Crystal Chandelier Porch', 'Hangs a sparkling crystal chandelier right over your welcome arch!', 'Chandelier Boogie', 'disco', 'So fancy! Dancing under a dazzling outdoor chandelier!'],
    ['Orbiting Golden Clover Halos', 'Spins rings of giant gleaming golden clovers around your hill!', 'Clover Halo Spin', 'carousel', 'Lucky palace! Spinning beneath golden clover halos!'],
    ['Anti-Gravity Royal Throne Pad', 'Activates a levitating golden-velvet throne beam!', 'Royal Levitation', 'ufo_float', 'Royalty doesn’t walk—your bunny gently levitates!'],
    ['Twin Confetti Guard Towers', 'Builds cute miniature castle turrets popping confetti!', 'Castle Guard Strut', 'royal_strut', 'Saluting from your adorable twin confetti castle turrets!'],
    ['Crowned Bunny-Blimp Mooring', 'Moors a tiny royal jeweled bunny blimp over your roof!', 'Royal Sky-Float', 'ufo_float', 'Floating up to wave at your personal royal mini-blimp!'],
    ['Diamond Rainbow Sky-Arch', 'Spans a huge glowing rainbow-diamond arch over Home Burrow!', 'Palace Party Disco', 'disco', 'Dazzling! Home Burrow is now visible from space!'],
    ['Supreme Emperor Flufftail Palace', 'Crowns your burrow with triple golden crowns, rainbow halos & royal blimps!', 'Emperor Flufftail Strut', 'royal_strut', 'LEVEL 20 PALACE! All hail Supreme Emperor Flufftail!'],
  ],
  meadow_bandstand: [
    ['Giant Rainbow Xylophone', 'Lines the stage front with oversized rainbow xylophone bars!', 'Xylophone Hop-Jam', 'band_jam', 'Plink-plonk-ping! Hopping a catchy tune on giant keys!'],
    ['Bouncing Trumpet Mascots', 'Adds cheerful bobbing brass-trumpet bunnies on stage!', 'Trumpet Bounce', 'bounce', 'Toot-boing! Bouncing in harmony with the brass mascots!'],
    ['Vinyl-Record Turntable Floor', 'Spins a giant glossy disco vinyl record right under the stage!', 'Turntable Disco', 'disco', 'Wicka-wicka-hop! Spinning on the giant turntable stage!'],
    ['Floating Saxophone Chorus', 'Orbits gleaming golden saxophones jazzing overhead!', 'Jazz Carousel', 'carousel', 'Smooth jazz! Twirling with the Floating Saxophone Chorus!'],
    ['Confetti Soundwave Towers', 'Erects twin booming speaker towers blasting colorful sparks!', 'Soundwave Boogie', 'disco', 'Drop the bass! Dancing between booming confetti speakers!'],
    ['Giant Tambourine Halo', 'Spins a jingling golden tambourine ring above the roof!', 'Tambourine Jam', 'band_jam', 'Shake-shake-hop! Keeping rhythm with the sky tambourine!'],
    ['Laser-Beam Spotlight Rig', 'Sweeps glowing cyan and magenta concert spotlights skyward!', 'Spotlight Disco', 'disco', 'Center stage! Grooving under dazzling concert spotlights!'],
    ['Orbiting Musical-Note Carousel', 'Swirls giant golden eighth-notes in a lively sky-ring!', 'Melody Carousel', 'carousel', 'Wheee! Surfing around on giant floating musical notes!'],
    ['Accordion-Playing Bunny Statues', 'Adds cute golden statues squeezing tiny accordions!', 'Polka Hop-Jam', 'band_jam', 'Oom-pah-hop! Dancing a joyful meadow polka!'],
    ['Neon Equalizer Pillars', 'Pulses stacked neon equalizer bars up every stage post!', 'Equalizer Groove', 'disco', 'Bouncing to the beat of glowing neon equalizer bars!'],
    ['Anti-Gravity Concert Levitator', 'Lifts performers weightlessly into a glowing spotlight beam!', 'Rockstar Levitation', 'ufo_float', 'Crowd goes wild! Levitating mid-solo in the spotlight!'],
    ['Giant Golden Harp Arch', 'Frames the bandstand with a shimmering golden harp arch!', 'Harp Symphony Jam', 'band_jam', 'Strum-sparkle! Playing heavenly chords on the giant harp!'],
    ['Floating Bass-Drum Balloon', 'Floats a gigantic booming bass-drum blimp over Buttercup Meadows!', 'Drum-Blimp Spin', 'carousel', 'BOOM-BOOM! Orbiting below the giant bass-drum balloon!'],
    ['Rainbow Rock-Star Crown', 'Crowns the stage roof with a spiky neon rock-star tiara!', 'Rockstar Strut', 'royal_strut', 'ENCORE! Strutting across the stage like a total legend!'],
    ['Mega Cosmic Bunny-Palooza Stage', 'Unleashes twin laser rings, floating orchestras & neon sky-arches!', 'Bunny-Palooza Finale', 'disco', 'LEVEL 20 HEADLINER! The greatest concert in meadow history!'],
  ],
  riverside_gazebo: [
    ['Rainbow Life-Preserver Deck', 'Hangs colorful pastel life-rings all around the railings!', 'Ducky Deck Bounce', 'ducky_bounce', 'Bouncing across the deck like a seaworthy sailor bunny!'],
    ['Giant Compass Rose Floor', 'Inlays a gleaming golden nautical compass on the gazebo floor!', 'Captain’s Compass Check', 'captain_steer', 'North-by-carrot! Charting a course across Bramble River!'],
    ['Bobbing Rubber-Ducky Fleet', 'Orbits a hilarious squad of squeaky yellow duckies overhead!', 'Squeaky Ducky Hop', 'ducky_bounce', 'Squeak-squeak-boing! Bouncing with the rubber-ducky fleet!'],
    ['Spinning Lighthouse Beacon', 'Tops the gazebo with a warm rotating river lighthouse lamp!', 'Lighthouse Spin', 'carousel', 'Shining bright! Spinning under the river lighthouse beam!'],
    ['Treasure-Chest Confetti Stack', 'Piles sparkling pirate treasure chests right beside the helm!', 'Captain’s Treasure Strut', 'royal_strut', 'Ahoy matey! Strutting past overflowing golden chests!'],
    ['Giant Anchor & Bubble Cannon', 'Mounts a silly brass bubble-cannon shooting rainbow bubbles!', 'Bubble-Deck Boogie', 'disco', 'Fire the bubbles! Dancing in a storm of river bubbles!'],
    ['Orbiting Paper-Boat Armada', 'Sails giant folded pastel paper boats around the roof!', 'Paper-Boat Carousel', 'carousel', 'Full sails! Twirling with the Paper-Boat Armada!'],
    ['Pirate-Hat Bunny Mascots', 'Posts adorable bicorn-hatted bunny deckhands on guard!', 'Captain’s Helm Spin', 'captain_steer', 'Aye-aye Captain! Spinning the brass ship wheel at full speed!'],
    ['Neon Coral-Reef Archway', 'Frames the waterfront deck in glowing cyan-and-coral arches!', 'Coral Cove Disco', 'disco', 'Making waves! Boogying beneath neon coral arches!'],
    ['Floating Starfish Sky-Ring', 'Hovers a spinning ring of giant pastel starfish overhead!', 'Starfish Sky-Float', 'ufo_float', 'Floating up to high-five giant hovering starfish!'],
    ['Giant Golden-Fish Weathervane', 'Spins a massive gleaming trophy fish atop the mast!', 'Spyglass Lookout', 'captain_steer', 'Fish ahoy! Spotting legendary splashes through the spyglass!'],
    ['Twin Water-Spout Fountains', 'Shoots playful twin turquoise water-spouts from the dock!', 'River Wish Toss', 'wish_toss', 'Splish-sparkle! Tossing a river wish into twin water-spouts!'],
    ['Sky-Pirate Carrot Airship', 'Orbits a swashbuckling carrot-shaped sky-ship overhead!', 'Airship Carousel', 'carousel', 'Hoist the greens! Racing beneath the Carrot Airship!'],
    ['Royal Admiral’s Crown Spire', 'Crowns the crow’s nest with a grand golden admiral’s crest!', 'Grand Admiral Strut', 'royal_strut', 'Salute! Grand Admiral of Bramble River reporting in!'],
    ['Grand Admiral Ducky Galleon', 'Transforms the gazebo with a colossal crowned mega-ducky & rainbow sails!', 'Admiral Ducky Ascension', 'ufo_float', 'LEVEL 20 FLEET! Floating above Admiral Ducky’s Grand Galleon!'],
  ],
  orchard_cider_press: [
    ['Caramel-Apple Ferris Ring', 'Spins glossy caramel-dipped apples in a big festive ring!', 'Caramel-Apple Spin', 'carousel', 'Sticky-sweet! Riding the Caramel-Apple Ferris Ring!'],
    ['Bouncing Apple-Barrel Trampoline', 'Adds a springy oak barrel bounce-pad right beside the press!', 'Barrel Bounce', 'bounce', 'Boing-crunch! Bouncing sky-high off the apple barrel!'],
    ['Fizzy Golden-Bubble Towers', 'Shoots sparkling cider fizz bubbles from twin brass nozzles!', 'Fizzy Cider Disco', 'disco', 'Fizz-pop! Dancing inside sparkling golden cider bubbles!'],
    ['Spinning Cinnamon-Stick Windmill', 'Mounts giant spinning cinnamon-stick blades on the roof!', 'Apple-Stomp Press', 'cider_stomp', 'Squish-stomp! Pressing extra-spiced cinnamon apple cider!'],
    ['Rainbow Orchard Bunting Arch', 'Strings glowing apple-shaped lanterns across the orchard!', 'Orchard Lantern Parade', 'lantern_parade', 'Prancing proudly beneath glowing apple-lantern arches!'],
    ['Giant Apple-Pie Tasting Counter', 'Lays out a steaming jumbo orchard pie counter with stools!', 'Warm Cider & Pie Sip', 'cafe_sip', 'Mmm! Sipping fizzy cider with fresh warm apple pie!'],
    ['Orbiting Cider-Jug Drones', 'Flies cheerful golden cider jugs in circles overhead!', 'Cider-Jug Carousel', 'carousel', 'Cheers! Spinning alongside flying golden cider jugs!'],
    ['Golden-Apple Disco Orb', 'Suspends a gleaming faceted golden apple disco ball!', 'Orchard Boogie', 'disco', 'Shine on! Grooving under the Golden-Apple Disco Orb!'],
    ['Twin Honey-Crisp Squeeze Presses', 'Adds turbo twin brass apple presses churning at double speed!', 'Turbo Cider Stomp', 'cider_stomp', 'SPLAT-FIZZ! Turbo-stomping the crispiest apples in the valley!'],
    ['Levitating Fizzy-Cider Fountain', 'Beams fizzy golden cider sparkles upward in a zero-G stream!', 'Fizzy Zero-G Float', 'ufo_float', 'Bubble-lift! Floating straight up in sparkling cider fizz!'],
    ['Giant Apple-Blossom Crown', 'Crowns the canopy with a colossal pink apple-blossom tiara!', 'Orchard Monarch Strut', 'royal_strut', 'Royalty of the Harvest! Strutting under giant blossoms!'],
    ['Orchard-Band Apple-Shaker Stage', 'Adds rhythmic apple-maraca percussion posts!', 'Harvest Jam', 'band_jam', 'Shake-shake-hop! Jamming a harvest hoe-down!'],
    ['Hovering Mega-Apple Zeppelin', 'Orbits an absurdly giant shiny red apple blimp overhead!', 'Apple-Blimp Spin', 'carousel', 'Look up! Racing beneath the Hovering Mega-Apple Zeppelin!'],
    ['Crystal Cider-Fizz Fireworks', 'Spins dual golden-and-berry firework pinwheels on the roof!', 'Harvest Fireworks Disco', 'disco', 'KABOOM-FIZZ! Sparkling cider fireworks light the orchard!'],
    ['Intergalactic Fizzy-Apple Factory', 'Crowned with cosmic golden-apple rings, jetpacks & rainbow fizz beams!', 'Cosmic Cider Ascension', 'ufo_float', 'LEVEL 20 BREWERY! Levitating in intergalactic fizzy cider!'],
  ],
  starlight_pavilion: [
    ['Glow-in-the-Dark Moon Cheese Pile', 'Stacks bouncy glowing golden cheese-moon wedges!', 'Moon-Cheese Bounce', 'bounce', 'Boing! Bouncing on glowing starlight moon-cheese!'],
    ['Orbiting Rocket-Carrot Fleet', 'Launches miniature glowing rocket-carrots orbiting the dome!', 'Rocket-Carrot Spin', 'carousel', '3-2-1 BLASTOFF! Orbiting with the Rocket-Carrot Fleet!'],
    ['Cosmic Disco Pulsar', 'Suspends a pulsing cyan-magenta galactic disco pulsar!', 'Galactic Boogie', 'disco', 'Far out! Grooving to the pulse of a cosmic disco star!'],
    ['Giant Crescent-Moon Swing', 'Hangs a glowing golden crescent moon to swing under the stars!', 'Moon-Swing Ride', 'swing', 'Swinging high on a glowing golden crescent moon!'],
    ['Rainbow Aurora Borealis Arch', 'Paints a shimmering floating aurora rainbow above the dome!', 'Aurora Float', 'ufo_float', 'Weightless wonder! Floating through shimmering aurora light!'],
    ['Floating Astronaut-Bunny Plushies', 'Sends tiny space-helmet bunny plushies tumbling in orbit!', 'Space-Bunny Spin', 'carousel', 'Ground control to Major Fluff! Orbiting with astro-bunnies!'],
    ['Starlight Laser Prism Towers', 'Erects twin crystal prism spires projecting cosmic halos!', 'Prism Laser Disco', 'disco', 'Dazzling! Dancing between twin starlight laser prisms!'],
    ['Anti-Gravity Zero-G Dance Pad', 'Turns the entire stone dais into a floating zero-G beam!', 'Zero-G Space Float', 'ufo_float', 'Whoa! Doing slow-motion flips in zero gravity!'],
    ['Spinning Milky-Way Orrery', 'Surrounds the dome with a colossal multi-planet solar ring!', 'Milky-Way Carousel', 'carousel', 'Twirling among pastel planets of the Milky-Way Orrery!'],
    ['Giant Golden-Comet Spire', 'Raises a blazing golden comet monument atop the observatory!', 'Star-Captain Strut', 'royal_strut', 'Strutting boldly where no bunny has hopped before!'],
    ['Twin Alien-Bunny Welcome Beacons', 'Adds friendly glowing neon-green alien-bunny antennae towers!', 'Alien-Bunny Boogie', 'disco', 'Beep-boop-hop! Dancing the universal bunny greeting!'],
    ['Orbiting Planetary Ring-Toss', 'Spins giant glowing Saturn-style rings tilted across the sky!', 'Saturn-Ring Carousel', 'carousel', 'Zooming round and round through tilted Saturn rings!'],
    ['Crystal Wormhole Portal Arch', 'Opens a swirling amethyst starlight portal arch on the dais!', 'Wormhole Float', 'ufo_float', 'Woooah! Hovering in front of the Crystal Wormhole Arch!'],
    ['Galactic Bunny-Crown Halo', 'Floats a gigantic jeweled starlight crown high above the dome!', 'Cosmic Sovereign Strut', 'royal_strut', 'Crowned Sovereign of the Starlight Skies!'],
    ['Empress of the Carrot-Cosmos', 'Unleashes triple Saturn halos, twin UFOs, rocket-carrots & galaxy crown!', 'Cosmic Carrot Ascension', 'ufo_float', 'LEVEL 20 COSMOS! Ascending into the Carrot-Galaxy!'],
  ],
};

// Map Lv.1..5 base activities so every single level 1..20 has a rich visible bunny activity!
const BASE_LEVEL_ACTIVITIES: Record<
  VillageProjectId,
  Array<{ activityName: string; activityKind: BuildingActivityKind }>
> = {
  bunny_playground: [
    { activityName: 'Slide & Swing', activityKind: 'slide' },
    { activityName: 'Balloon Swing', activityKind: 'swing' },
    { activityName: 'Giant Carrot Bounce', activityKind: 'bounce' },
    { activityName: 'Playground Disco', activityKind: 'disco' },
    { activityName: 'Blimp Sky-Spin', activityKind: 'carousel' },
  ],
  bakery_patio: [
    { activityName: 'Cozy Cocoa Sip', activityKind: 'cafe_sip' },
    { activityName: 'Donut Juggle', activityKind: 'pie_juggle' },
    { activityName: 'Cake Tasting Hop', activityKind: 'cafe_sip' },
    { activityName: 'Espresso Fizz Hop', activityKind: 'cafe_sip' },
    { activityName: 'Pie-UFO Tractor Beam', activityKind: 'ufo_float' },
  ],
  butterfly_garden: [
    { activityName: 'Butterfly Twirl', activityKind: 'butterfly_twirl' },
    { activityName: 'Sunflower Ballet', activityKind: 'butterfly_twirl' },
    { activityName: 'Crystal Monarch Dance', activityKind: 'butterfly_twirl' },
    { activityName: 'Floral Halo Spin', activityKind: 'carousel' },
    { activityName: 'Rainbow Dome Twirl', activityKind: 'butterfly_twirl' },
  ],
  wishing_fountain: [
    { activityName: 'Wish-Coin Toss', activityKind: 'wish_toss' },
    { activityName: 'Golden Koi Wish', activityKind: 'wish_toss' },
    { activityName: 'Crystal Orb Levitation', activityKind: 'ufo_float' },
    { activityName: 'Solar Orrery Spin', activityKind: 'carousel' },
    { activityName: 'Carrot-Satellite Float', activityKind: 'ufo_float' },
  ],
  lantern_promenade: [
    { activityName: 'Lantern Chime Dance', activityKind: 'lantern_parade' },
    { activityName: 'Banner Parade', activityKind: 'lantern_parade' },
    { activityName: 'Cool-Shades Strut', activityKind: 'royal_strut' },
    { activityName: 'Fireworks Boogie', activityKind: 'disco' },
    { activityName: 'Sky-Dragon Parade', activityKind: 'lantern_parade' },
  ],
  burrow_makeover: [
    { activityName: 'Garden Arch Pose', activityKind: 'royal_strut' },
    { activityName: 'Red-Carpet Strut', activityKind: 'royal_strut' },
    { activityName: 'Topiary Lawn Stroll', activityKind: 'royal_strut' },
    { activityName: 'Floating Crown Pose', activityKind: 'royal_strut' },
    { activityName: 'Palace Beacon Boogie', activityKind: 'disco' },
  ],
  meadow_bandstand: [
    { activityName: 'Meadow Stage Jam', activityKind: 'band_jam' },
    { activityName: 'Tuba & Drum Solo', activityKind: 'band_jam' },
    { activityName: 'Neon Stage Boogie', activityKind: 'disco' },
    { activityName: 'Disco Ball Dance', activityKind: 'disco' },
    { activityName: 'Music-Crest Finale', activityKind: 'band_jam' },
  ],
  riverside_gazebo: [
    { activityName: 'Riverfront Lookout', activityKind: 'captain_steer' },
    { activityName: 'Brass Spyglass Scan', activityKind: 'captain_steer' },
    { activityName: 'Giant Ducky Bounce', activityKind: 'ducky_bounce' },
    { activityName: 'Captain’s Wheel Spin', activityKind: 'captain_steer' },
    { activityName: 'Pirate Crow’s Nest Pose', activityKind: 'captain_steer' },
  ],
  orchard_cider_press: [
    { activityName: 'Apple Cider Stomp', activityKind: 'cider_stomp' },
    { activityName: 'Giant Apple Hop', activityKind: 'cider_stomp' },
    { activityName: 'Mega Cider Mug Sip', activityKind: 'cafe_sip' },
    { activityName: 'Apple-Gear Stomp', activityKind: 'cider_stomp' },
    { activityName: 'Cider Jetpack Hover', activityKind: 'ufo_float' },
  ],
  starlight_pavilion: [
    { activityName: 'Stargazer Hover', activityKind: 'ufo_float' },
    { activityName: 'Brass Telescope Gaze', activityKind: 'captain_steer' },
    { activityName: 'Saturn Ring Spin', activityKind: 'carousel' },
    { activityName: 'Constellation Float', activityKind: 'ufo_float' },
    { activityName: 'Bunny UFO Tractor Beam', activityKind: 'ufo_float' },
  ],
};

export function getBaseActivityForLevel(
  id: VillageProjectId,
  level: number,
): { activityName: string; activityKind: BuildingActivityKind } {
  const list = BASE_LEVEL_ACTIVITIES[id];
  const idx = Math.max(0, Math.min(list.length - 1, level - 1));
  return list[idx];
}

export function getExtraUpgradesForProject(id: VillageProjectId): ProjectLevelUpgradeEntry[] {
  const rows = EXTRA_TIER_DATA[id];
  return rows.map((row, idx) => ({
    level: idx + 6,
    title: row[0],
    teaser: row[1],
    activityName: row[2],
    activityKind: row[3],
    interactBonusMsg: row[4],
  }));
}

export interface HighTierBuilderContext {
  registerTier: (id: VillageProjectId, level: number, grp: THREE.Group) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  materials: {
    goldMat: THREE.Material;
    creamMat: THREE.Material;
    neonPinkMat: THREE.Material;
    neonCyanMat: THREE.Material;
    carrotOrangeMat: THREE.Material;
    velvetRedMat: THREE.Material;
    chromeMat: THREE.Material;
    duckYellowMat: THREE.Material;
    pastelPinkMat: THREE.Material;
    pastelYellowMat: THREE.Material;
    pastelBlueMat: THREE.Material;
    pastelMintMat: THREE.Material;
    lanternGlowMat: THREE.Material;
    beamGlowMat: THREE.Material;
    rainbowMats: THREE.Material[];
  };
  animatedSpinners: Array<{ obj: THREE.Object3D; speed: number; axis?: 'x' | 'y' | 'z' }>;
  animatedBobbers: Array<{
    obj: THREE.Object3D;
    baseY: number;
    amp: number;
    speed: number;
    phase: number;
  }>;
  animatedOrbiters: Array<{
    obj: THREE.Object3D;
    cx: number;
    cy: number;
    cz: number;
    radius: number;
    speed: number;
    phase: number;
    faceTangent?: boolean;
  }>;
  lanternBaseOffset?: { x: number; y: number; z: number };
}

/**
 * Generates distinct, creative, escalating 3D visual additions for Levels 6 through 20
 * on every Village Project. All expansions stay within ~5.4m radius horizontally and climb
 * joyfully upward so buildings grow grander & funnier without ever crowding neighbors!
 */
export function buildLevels6To20Meshes(ctx: HighTierBuilderContext): void {
  const {
    registerTier,
    trackGeo,
    materials: m,
    animatedSpinners,
    animatedBobbers,
    animatedOrbiters,
  } = ctx;

  // Shared lightweight geometries across all 10 buildings × 15 tiers for crisp performance
  const padRingGeo = trackGeo(new THREE.TorusGeometry(4.35, 0.16, 8, 28));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 2.3, 8));
  const orbSmallGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const orbMedGeo = trackGeo(new THREE.SphereGeometry(0.46, 12, 10));
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.32, 0));
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.78, 8));
  const earGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.56, 5, 8));
  const plushBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.32, 0.42, 6, 10));
  const plushHeadGeo = trackGeo(new THREE.SphereGeometry(0.3, 10, 8));
  const haloSmallGeo = trackGeo(new THREE.TorusGeometry(2.4, 0.08, 8, 28));
  const haloMedGeo = trackGeo(new THREE.TorusGeometry(3.45, 0.09, 8, 32));
  const haloGrandGeo = trackGeo(new THREE.TorusGeometry(4.4, 0.12, 8, 36));
  const archGeo = trackGeo(new THREE.TorusGeometry(4.15, 0.14, 8, 28, Math.PI));
  const beamGeo = trackGeo(new THREE.ConeGeometry(1.75, 4.2, 16, 1, true));
  const crownBandGeo = trackGeo(new THREE.CylinderGeometry(1.35, 1.15, 0.62, 14, 1, true));
  const pennantGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.58, 3));
  const cushionGeo = trackGeo(new THREE.CylinderGeometry(0.92, 1.0, 0.36, 16));

  const projectTheme: Record<
    VillageProjectId,
    { primary: THREE.Material; secondary: THREE.Material; accent: THREE.Material; heightBoost: number; offset?: [number, number, number] }
  > = {
    bunny_playground: { primary: m.pastelPinkMat, secondary: m.pastelYellowMat, accent: m.neonCyanMat, heightBoost: 0 },
    bakery_patio: { primary: m.neonPinkMat, secondary: m.carrotOrangeMat, accent: m.creamMat, heightBoost: 0.4 },
    butterfly_garden: { primary: m.neonCyanMat, secondary: m.pastelMintMat, accent: m.neonPinkMat, heightBoost: 0.3 },
    wishing_fountain: { primary: m.goldMat, secondary: m.neonCyanMat, accent: m.pastelBlueMat, heightBoost: 0.5 },
    lantern_promenade: {
      primary: m.lanternGlowMat,
      secondary: m.velvetRedMat,
      accent: m.goldMat,
      heightBoost: 0.8,
      offset: ctx.lanternBaseOffset
        ? [ctx.lanternBaseOffset.x, ctx.lanternBaseOffset.y, ctx.lanternBaseOffset.z]
        : [0, 0, 14],
    },
    burrow_makeover: { primary: m.velvetRedMat, secondary: m.goldMat, accent: m.neonPinkMat, heightBoost: 1.0, offset: [0, 0, 1.8] },
    meadow_bandstand: { primary: m.pastelYellowMat, secondary: m.neonPinkMat, accent: m.neonCyanMat, heightBoost: 1.2 },
    riverside_gazebo: { primary: m.duckYellowMat, secondary: m.neonCyanMat, accent: m.goldMat, heightBoost: 1.0 },
    orchard_cider_press: { primary: m.velvetRedMat, secondary: m.carrotOrangeMat, accent: m.goldMat, heightBoost: 0.8 },
    starlight_pavilion: { primary: m.neonCyanMat, secondary: m.neonPinkMat, accent: m.goldMat, heightBoost: 2.2 },
  };

  const makeCuteBunnyMascot = (bodyMat: THREE.Material, accentMat: THREE.Material, scale = 1) => {
    const b = new THREE.Group();
    const body = new THREE.Mesh(plushBodyGeo, bodyMat);
    body.position.y = 0.52;
    const head = new THREE.Mesh(plushHeadGeo, bodyMat);
    head.position.y = 1.04;
    const earL = new THREE.Mesh(earGeo, bodyMat);
    earL.position.set(-0.13, 1.54, 0);
    earL.rotation.z = 0.12;
    const earR = new THREE.Mesh(earGeo, bodyMat);
    earR.position.set(0.13, 1.54, 0);
    earR.rotation.z = -0.12;
    const bow = new THREE.Mesh(starGeo, accentMat);
    bow.scale.setScalar(0.55);
    bow.position.set(0, 0.8, 0.3);
    b.add(body, head, earL, earR, bow);
    b.scale.setScalar(scale);
    return b;
  };

  const allIds = Object.keys(projectTheme) as VillageProjectId[];
  allIds.forEach((id, pIdx) => {
    const th = projectTheme[id];
    const [ox, oy, oz] = th.offset ?? [0, 0, 0];
    const hb = th.heightBoost;

    const wrap = (level: number, build: (g: THREE.Group) => void) => {
      const grp = new THREE.Group();
      if (ox !== 0 || oy !== 0 || oz !== 0) {
        grp.position.set(ox, oy, oz);
      }
      build(grp);
      registerTier(id, level, grp);
    };

    // Lv.6: Expanded Festive Rim Border + Bouncy Marshmallow/Cushion Pad
    wrap(6, (g) => {
      const border = new THREE.Mesh(padRingGeo, th.primary);
      border.rotation.x = Math.PI / 2;
      border.position.y = 0.16;
      g.add(border);
      const pad = new THREE.Mesh(cushionGeo, th.secondary);
      pad.position.set(3.45, 0.24, 2.35);
      const padTop = new THREE.Mesh(cushionGeo, m.creamMat);
      padTop.scale.set(0.76, 0.45, 0.76);
      padTop.position.set(3.45, 0.48, 2.35);
      g.add(pad, padTop);
      animatedBobbers.push({ obj: padTop, baseY: 0.48, amp: 0.08, speed: 3.4, phase: pIdx });
    });

    // Lv.7: Spinning Mini-Carousel Ring with 6 Floating Themed Charms
    wrap(7, (g) => {
      const car = new THREE.Group();
      car.position.set(0, 4.6 + hb, 0);
      const ring = new THREE.Mesh(haloSmallGeo, m.goldMat);
      ring.rotation.x = Math.PI / 2;
      car.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const charm = new THREE.Mesh(i % 2 === 0 ? orbSmallGeo : coneGeo, m.rainbowMats[(i + pIdx) % m.rainbowMats.length]);
        charm.position.set(Math.cos(a) * 2.4, -0.32, Math.sin(a) * 2.4);
        car.add(charm);
      }
      g.add(car);
      animatedSpinners.push({ obj: car, speed: 0.92, axis: 'y' });
    });

    // Lv.8: Bubbly Neon Festoon Posts (4 Corners with Floating Glowing Orbs)
    wrap(8, (g) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const px = Math.cos(a) * 4.25;
        const pz = Math.sin(a) * 4.25;
        const post = new THREE.Mesh(postGeo, m.creamMat);
        post.position.set(px, 1.15, pz);
        const orb = new THREE.Mesh(orbSmallGeo, i % 2 === 0 ? th.primary : th.accent);
        orb.position.set(px, 2.55, pz);
        g.add(post, orb);
        animatedBobbers.push({ obj: orb, baseY: 2.55, amp: 0.14, speed: 2.8 + i * 0.25, phase: i + pIdx });
      }
    });

    // Lv.9: Twin Giant Adorable Bunny-Plush Mascots Flanking the Entrance!
    wrap(9, (g) => {
      [-3.55, 3.55].forEach((mx, side) => {
        const mascot = makeCuteBunnyMascot(side === 0 ? th.primary : th.secondary, m.goldMat, 1.05);
        mascot.position.set(mx, 0.1, 2.85);
        mascot.rotation.y = side === 0 ? 0.35 : -0.35;
        g.add(mascot);
        animatedBobbers.push({ obj: mascot, baseY: 0.1, amp: 0.16, speed: 3.1, phase: side * 1.4 + pIdx });
      });
    });

    // Lv.10: Twin Confetti Cannon / Starburst Party Towers!
    wrap(10, (g) => {
      [-3.8, 3.8].forEach((tx, side) => {
        const tower = new THREE.Group();
        tower.position.set(tx, 0.15, -2.5);
        const tube = new THREE.Mesh(postGeo, side === 0 ? m.neonPinkMat : m.neonCyanMat);
        tube.scale.set(2.2, 1.15, 2.2);
        tube.position.y = 1.3;
        const burst = new THREE.Group();
        burst.position.y = 3.05;
        for (let k = 0; k < 5; k++) {
          const ka = (k / 5) * Math.PI * 2;
          const st = new THREE.Mesh(starGeo, m.rainbowMats[(k + side * 2) % m.rainbowMats.length]);
          st.scale.setScalar(0.62);
          st.position.set(Math.cos(ka) * 0.52, (k % 2) * 0.28, Math.sin(ka) * 0.52);
          burst.add(st);
        }
        tower.add(tube, burst);
        g.add(tower);
        animatedSpinners.push({ obj: burst, speed: side === 0 ? 1.8 : -1.8, axis: 'y' });
      });
    });

    // Lv.11: Towering Stacked Ridiculous Themed Monument Spire (e.g. Cupcakes/Coins/Duckies/Cheeses)
    wrap(11, (g) => {
      const spire = new THREE.Group();
      spire.position.set(-3.95, 0.1, 0.2);
      for (let t = 0; t < 4; t++) {
        const sc = 1.0 - t * 0.17;
        const tier = new THREE.Mesh(
          t % 2 === 0 ? orbMedGeo : cushionGeo,
          m.rainbowMats[(t + pIdx) % m.rainbowMats.length],
        );
        tier.scale.set(sc, sc * 0.85, sc);
        tier.position.y = 0.55 + t * 0.72;
        spire.add(tier);
      }
      const topper = new THREE.Mesh(starGeo, m.goldMat);
      topper.position.y = 3.65;
      spire.add(topper);
      g.add(spire);
      animatedSpinners.push({ obj: topper, speed: 2.2, axis: 'y' });
    });

    // Lv.12: Floating Sky-Ring of Orbiting Pastel Mini-Floats!
    wrap(12, (g) => {
      for (let i = 0; i < 3; i++) {
        const floater = new THREE.Group();
        const core = new THREE.Mesh(orbSmallGeo, m.rainbowMats[(i * 2 + pIdx) % m.rainbowMats.length]);
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.05, 6, 14)), m.goldMat);
        ring.rotation.x = Math.PI / 2;
        floater.add(core, ring);
        g.add(floater);
        animatedOrbiters.push({
          obj: floater,
          cx: 0,
          cy: 6.2 + hb,
          cz: 0,
          radius: 3.6,
          speed: 0.75,
          phase: (i / 3) * Math.PI * 2 + pIdx * 0.4,
        });
      }
    });

    // Lv.13: Musical / Festive Spinning Disco Pinwheel Rig!
    wrap(13, (g) => {
      const rig = new THREE.Group();
      rig.position.set(0, 5.8 + hb, 0);
      const ring = new THREE.Mesh(haloMedGeo, th.accent);
      ring.rotation.x = Math.PI / 2;
      rig.add(ring);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const flag = new THREE.Mesh(pennantGeo, m.rainbowMats[i % m.rainbowMats.length]);
        flag.position.set(Math.cos(a) * 3.45, -0.35, Math.sin(a) * 3.45);
        flag.rotation.z = Math.PI;
        rig.add(flag);
      }
      g.add(rig);
      animatedSpinners.push({ obj: rig, speed: -0.78, axis: 'y' });
    });

    // Lv.14: Giant Pastel Ferris-Wheel / Rotating Starlight Halo!
    wrap(14, (g) => {
      const wheel = new THREE.Group();
      wheel.position.set(0, 6.9 + hb, -2.4);
      const rim = new THREE.Mesh(haloSmallGeo, th.primary);
      wheel.add(rim);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pod = new THREE.Mesh(orbSmallGeo, m.rainbowMats[i % m.rainbowMats.length]);
        pod.position.set(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0);
        wheel.add(pod);
      }
      g.add(wheel);
      animatedSpinners.push({ obj: wheel, speed: 0.65, axis: 'z' });
    });

    // Lv.15: Giant Glowing Neon Bunny-Ear Entrance Archway!
    wrap(15, (g) => {
      const arch = new THREE.Mesh(archGeo, th.primary);
      arch.position.y = 0.2;
      g.add(arch);
      [-1.05, 1.05].forEach((ex) => {
        const bigEar = new THREE.Mesh(earGeo, th.accent);
        bigEar.scale.set(2.3, 2.4, 2.3);
        bigEar.position.set(ex, 5.15, 0);
        bigEar.rotation.z = ex > 0 ? -0.18 : 0.18;
        g.add(bigEar);
      });
    });

    // Lv.16: Anti-Gravity Shimmering Levitation Tractor Beam!
    wrap(16, (g) => {
      const beam = new THREE.Mesh(beamGeo, m.beamGlowMat);
      beam.position.set(0, 3.6 + hb * 0.5, 0);
      const topRing = new THREE.Mesh(haloSmallGeo, m.neonCyanMat);
      topRing.scale.setScalar(0.75);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.set(0, 5.7 + hb * 0.5, 0);
      g.add(beam, topRing);
      animatedSpinners.push({ obj: topRing, speed: 1.5, axis: 'y' });
    });

    // Lv.17: Giant Rainbow Sky-Banner Spire + Floating Trophy Gems!
    wrap(17, (g) => {
      const spire = new THREE.Group();
      spire.position.set(3.95, 0.1, -0.4);
      const pole = new THREE.Mesh(postGeo, m.goldMat);
      pole.scale.set(1.2, 2.4, 1.2);
      pole.position.y = 2.75;
      const gem = new THREE.Mesh(starGeo, th.primary);
      gem.scale.setScalar(1.85);
      gem.position.y = 5.95;
      spire.add(pole, gem);
      g.add(spire);
      animatedSpinners.push({ obj: gem, speed: 1.9, axis: 'y' });
      animatedBobbers.push({ obj: gem, baseY: 5.95, amp: 0.25, speed: 2.3, phase: pIdx + 1.2 });
    });

    // Lv.18: Orbiting Grand Sky-Fleet (Cute Mini Bunny-Airships Circling High Above!)
    wrap(18, (g) => {
      for (let i = 0; i < 2; i++) {
        const ship = new THREE.Group();
        const hull = new THREE.Mesh(orbMedGeo, i === 0 ? th.primary : m.goldMat);
        hull.scale.set(0.85, 0.78, 1.65);
        const earL = new THREE.Mesh(earGeo, m.creamMat);
        earL.position.set(-0.22, 0.62, 0.2);
        const earR = new THREE.Mesh(earGeo, m.creamMat);
        earR.position.set(0.22, 0.62, 0.2);
        ship.add(hull, earL, earR);
        g.add(ship);
        animatedOrbiters.push({
          obj: ship,
          cx: 0,
          cy: 8.6 + hb,
          cz: 0,
          radius: 4.5,
          speed: 0.64,
          phase: i * Math.PI + pIdx * 0.7,
          faceTangent: true,
        });
      }
    });

    // Lv.19: Colossal Floating Jeweled Royal Bunny Crown!
    wrap(19, (g) => {
      const crown = new THREE.Group();
      crown.position.set(0, 8.8 + hb, 0);
      const band = new THREE.Mesh(crownBandGeo, m.goldMat);
      crown.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(coneGeo, m.goldMat);
        spike.position.set(Math.cos(a) * 1.22, 0.65, Math.sin(a) * 1.22);
        const gem = new THREE.Mesh(starGeo, m.rainbowMats[i % m.rainbowMats.length]);
        gem.scale.setScalar(0.7);
        gem.position.set(Math.cos(a) * 1.26, 0.05, Math.sin(a) * 1.26);
        crown.add(spike, gem);
      }
      g.add(crown);
      animatedSpinners.push({ obj: crown, speed: 0.85, axis: 'y' });
      animatedBobbers.push({ obj: crown, baseY: 8.8 + hb, amp: 0.3, speed: 1.7, phase: pIdx });
    });

    // Lv.20: GRAND FINALE — Twin Interlocking Rainbow Gyro-Halos + Sky Aurora Cathedral Crown!
    wrap(20, (g) => {
      const finale = new THREE.Group();
      finale.position.set(0, 10.6 + hb, 0);
      const r1 = new THREE.Mesh(haloGrandGeo, m.neonPinkMat);
      r1.rotation.x = Math.PI / 3.2;
      const r2 = new THREE.Mesh(haloGrandGeo, m.neonCyanMat);
      r2.rotation.x = -Math.PI / 3.2;
      r2.rotation.y = Math.PI / 2;
      const r3 = new THREE.Mesh(haloMedGeo, m.goldMat);
      r3.rotation.x = Math.PI / 2;
      const coreStar = new THREE.Mesh(starGeo, m.goldMat);
      coreStar.scale.setScalar(2.6);
      finale.add(r1, r2, r3, coreStar);
      g.add(finale);
      animatedSpinners.push({ obj: finale, speed: 0.95, axis: 'y' });
      animatedBobbers.push({ obj: finale, baseY: 10.6 + hb, amp: 0.38, speed: 1.5, phase: pIdx + 0.5 });
    });
  });
}
