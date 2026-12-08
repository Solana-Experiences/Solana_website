/* Starter content. Used the first time the site loads (preview mode) and
   imported into Supabase by schema.sql's companion seed step. Everything
   here is editable from /admin. */
window.SOLANA_SEED = (function () {
  const G = (n) => "assets/img/gallery/post-" + String(n).padStart(2, "0") + ".jpg";
  const P = (n) => "assets/img/products/" + n;

  const settings = {
    siteName: "Solana",
    tagline: "Every Pour Has a Story",
    logo: "assets/img/brand/logo.png",
    logoLight: "assets/img/brand/logo-cream.png",
    favicon: "assets/img/brand/favicon.png",
    seoDescription: "Solana — Brazilian-inspired craft beer experiences in Pune. Beer. Barbecue. Bossa Nova.",
    theme: {
      colors: {
        primary: "#6E1F33",   // Solana maroon (logo)
        secondary: "#E2A33B", // sun gold
        accent: "#D9481C",    // Fogo fire
        green: "#1E5E3A",     // Floresta
        plum: "#4A1E4F",      // Praia
        teal: "#1C9C97",      // sea
        bg: "#FBF1D9",        // cream
        surface: "#FFF9EC",
        text: "#2B1418",
        onDark: "#FBF1D9"
      },
      fonts: { display: "DM Serif Display", script: "Yellowtail", body: "Nunito" },
      radius: 18,
      buttonShape: "pill",
      pattern: true,
      parade: true
    },
    contact: {
      email: "hello@solanaexperiences.in",
      phone: "",
      whatsapp: "",
      instagram: "",
      facebook: "",
      address: "Pune, Maharashtra",
      hours: "Gatherings on weekends — see events"
    },
    footer: {
      blurb: "A little Brazilian sunshine, some seriously good beer, barbecue straight off the grill and the smooth sounds of Bossa Nova.",
      legal: "Marketed by Confluence Brew Works LLP, Pune – 411016",
      warning: "Statutory warning: Consumption of alcohol is injurious to health. Do not drink and drive. For adults of age 21 and above only."
    },
    ageGate: {
      enabled: true,
      minAge: 21,
      title: "Olá! Before you come in…",
      text: "Solana is a craft beer brand. Please confirm you are of legal drinking age.",
      yes: "I'm 21 or older",
      no: "Not yet"
    },
    productTypes: [
      { name: "Beer", subtypes: ["Lager", "IPA", "Tripel", "Ale", "Wheat", "Stout", "Seasonal"] },
      { name: "Food", subtypes: ["Churrasco", "Sides", "Desserts"] },
      { name: "Merchandise", subtypes: ["Apparel", "Glassware", "Accessories"] }
    ]
  };

  const pages = [
    {
      id: "pg_home", slug: "home", title: "Home", navLabel: "Home", showInNav: true, navOrder: 0, published: true,
      sections: [
        { id: "s1", type: "hero", data: { eyebrow: "Pune · Estd 2026", script: "Solana", title: "A little Brazilian sunshine, poured.", subtitle: "Craft beer, barbecue straight off the grill and the smooth sounds of Bossa Nova. Come for the beer. Stay for the experience.", height: "lg", showArt: true, buttons: [{ label: "Upcoming events", href: "events.html", style: "primary" }, { label: "Meet the beers", href: "products.html", style: "ghost" }] } },
        { id: "s2", type: "marquee", data: { text: "Beer ✺ Barbecue ✺ Bossa Nova ✺ Every pour has a story ✺ Come for the beer ✺ Stay for the experience ✺", bg: "gold" } },
        { id: "s3", type: "products", data: { eyebrow: "The line-up", title: "Three beers. Three stories.", subtitle: "Something light and refreshing. Something with a little bitterness and attitude. Something golden with a touch of sweetness. No favourites imposed — just discover what speaks to you.", filter: "current", limit: 6, bg: "cream" } },
        { id: "s4", type: "events", data: { eyebrow: "Save the date", title: "Upcoming gatherings", subtitle: "Open grills, live Bossa Nova and long conversations. Here's where to find us next.", filter: "upcoming", limit: 3, showAllLink: true, bg: "maroon" } },
        { id: "s5", type: "text", data: { eyebrow: "So·la·na (n.)", title: "The warm South American sun.", body: "A feeling of escape, celebration and good company.\n\nWe're bringing a little South American soul to Pune, one gathering at a time. No fancy rules. No stiff soirées. No ordinary evenings. Just good beer, great food, beautiful music and even better company.", image: G(1), imageSide: "right", imageSize: "md", button: { label: "Our story", href: "about.html" }, bg: "cream" } },
        { id: "s6", type: "products", data: { eyebrow: "Brewing now", title: "On the horizon", subtitle: "New pours in the works. Be the first to know.", filter: "upcoming", limit: 3, bg: "gold" } },
        { id: "s7", type: "pillars", data: { eyebrow: "The Solana way of life", title: "Beer. Barbecue. Bossa Nova.", subtitle: "Not just another beer. Not just another party.", items: [
          { title: "The Pour", text: "A good beer isn't just poured. It's experienced.", image: G(6) },
          { title: "The Fire", text: "Fire brings the flavours. People make the memories.", image: G(12) },
          { title: "The Rhythm", text: "No dance floor required. Just let the rhythm find you.", image: G(23) },
          { title: "The Escape", text: "No flights. No itineraries. Just a little escape from the ordinary.", image: G(27) }
        ], button: { label: "The Solana Experience", href: "experience.html" }, bg: "pattern" } },
        { id: "s8", type: "carousel", data: { eyebrow: "From the backyard", title: "Moments worth staying for", carouselId: "car_moments", bg: "cream" } },
        { id: "s9", type: "cta", data: { title: "Come for the beer. Stay for the experience.", text: "Hosting something? Want Solana on tap? We'd love to hear from you.", button: { label: "Write to us", href: "contact.html" }, bg: "fire" } }
      ]
    },
    {
      id: "pg_about", slug: "about", title: "About", navLabel: "About", showInNav: true, navOrder: 1, published: true,
      sections: [
        { id: "a1", type: "hero", data: { eyebrow: "Our story", script: "Olá,", title: "we're Solana.", subtitle: "What happens when you bring together a little Brazilian sunshine, some seriously good beer, barbecue straight off the grill and the smooth sounds of Bossa Nova?", height: "md", showArt: true, bgImage: G(2) } },
        { id: "a2", type: "text", data: { eyebrow: "You get Solana", title: "A backyard that feels a little like Brazil.", body: "Think chilled craft beer, sizzling meat, smoky flavours, acoustic guitars, happy conversations, spontaneous games and a backyard that feels a little like Brazil.\n\nNo fancy rules. No stiff soirées. No ordinary evenings. Just good beer, great food, beautiful music and even better company.\n\nSo, grab a glass, find your rhythm, follow the smoke and stay a little longer.", image: G(4), imageSide: "left", imageSize: "md", bg: "cream" } },
        { id: "a3", type: "text", data: { eyebrow: "Behind the brew", title: "Every beer begins long before it reaches your glass.", body: "With ingredients carefully considered, flavours thoughtfully developed and a brewing process that brings everything together.\n\nMalts give character. Hops bring their personality. Yeast works its quiet magic. And somewhere between science and imagination, a new story takes shape. That's the beauty of the craft.", image: G(8), imageSide: "right", imageSize: "md", bg: "white" } },
        { id: "a4", type: "gallery", data: { eyebrow: "Moodboard", title: "Sunshine, smoke & strings", images: [G(0), G(3), G(5), G(10), G(13), G(21), G(24), G(28)], columns: 4, bg: "cream" } },
        { id: "a5", type: "cta", data: { title: "Find your rhythm with us.", text: "See where we're gathering next.", button: { label: "Upcoming events", href: "events.html" }, bg: "maroon" } }
      ]
    },
    {
      id: "pg_products", slug: "products", title: "Our Beers", navLabel: "Our Beers", showInNav: true, navOrder: 2, published: true,
      sections: [
        { id: "p1", type: "hero", data: { eyebrow: "The line-up", script: "Three", title: "personalities. Three flavour journeys.", subtitle: "Praia, Fogo and Floresta — each named for a piece of Brazil, each with its own story to tell.", height: "sm", showArt: false, bgImage: G(10) } },
        { id: "p2", type: "products", data: { eyebrow: "Pouring now", title: "Current line-up", filter: "current", limit: 24, layout: "detailed", bg: "cream" } },
        { id: "p3", type: "products", data: { eyebrow: "Coming soon", title: "Upcoming pours", filter: "upcoming", limit: 12, bg: "gold" } },
        { id: "p4", type: "cta", data: { title: "Want Solana at your venue?", text: "Trade, distribution and collaborations — let's talk.", button: { label: "Get in touch", href: "contact.html" }, bg: "plum" } }
      ]
    },
    {
      id: "pg_events", slug: "events", title: "Events", navLabel: "Events", showInNav: true, navOrder: 3, published: true,
      sections: [
        { id: "e1", type: "hero", data: { eyebrow: "Gatherings", script: "Tonight", title: "has a Brazilian soundtrack.", subtitle: "Not every weekend needs a plan. Put your phone away and let the evening unfold.", height: "sm", showArt: true, bgImage: G(5) } },
        { id: "e2", type: "events", data: { eyebrow: "Coming up", title: "Upcoming events", filter: "upcoming", limit: 50, bg: "cream" } },
        { id: "e3", type: "events", data: { eyebrow: "Memories", title: "Past gatherings", filter: "past", limit: 6, bg: "white" } },
        { id: "e4", type: "cta", data: { title: "Host a Solana evening", text: "Private parties, brand collaborations and backyard takeovers.", button: { label: "Write to us", href: "contact.html" }, bg: "green" } }
      ]
    },
    {
      id: "pg_experience", slug: "experience", title: "The Solana Experience", navLabel: "The Experience", showInNav: true, navOrder: 4, published: true,
      sections: [
        { id: "x1", type: "hero", data: { eyebrow: "The Solana promise", script: "Every pour", title: "has a story.", subtitle: "Some evenings are about going out. Others are about getting carried away by the experience. Welcome to the Solana way of life.", height: "md", showArt: true, bgImage: G(27) } },
        { id: "x2", type: "pillars", data: { eyebrow: "Our promise", title: "What you'll always find at Solana", items: [
          { icon: "☀️", title: "No fancy rules", text: "Come as you are. Stay as long as you like." },
          { icon: "🍺", title: "A beautiful pour", text: "Beer poured just right, every single time." },
          { icon: "🔥", title: "Fire & flavour", text: "Proper churrasco — no shortcuts, no hurry." },
          { icon: "🎸", title: "Real music", text: "Live Bossa Nova and MPB that's part of the evening, not background noise." }
        ], bg: "cream" } },
        { id: "x3", type: "text", data: { eyebrow: "Pillar one", title: "The Pour", body: "There's a moment between the first crack and the first sip that deserves its own appreciation. The gentle hiss. The golden flow. The rising froth. The aroma that escapes as the glass fills.\n\nA good beer isn't just poured. It's experienced. Take a moment. Find your rhythm. Enjoy the pour.", image: G(9), imageSide: "right", imageSize: "md", bg: "white" } },
        { id: "x4", type: "text", data: { eyebrow: "Pillar two", title: "The Fire", body: "Forget the fancy table settings. Give us an open grill, a few good cuts of meat, music in the background and people who know how to enjoy an evening.\n\nThe crackle of charcoal. The slow dance of smoke. Meat meeting flame. No shortcuts. No hurry. Just fire, patience and a little passion. This is the Brazilian backyard spirit.", image: G(15), imageSide: "left", imageSize: "md", bg: "fire" } },
        { id: "x5", type: "text", data: { eyebrow: "Pillar three", title: "The Rhythm", body: "Some music doesn't ask you to dance. It simply makes you feel.\n\nFrom the timeless melodies of João Gilberto and Tom Jobim to the storytelling of Brazilian MPB — a live guitar, a voice that makes you pause, a little percussion. At Solana, music isn't background entertainment. It's part of the experience.", image: G(26), imageSide: "right", imageSize: "md", bg: "plum" } },
        { id: "x6", type: "text", data: { eyebrow: "Pillar four", title: "The Escape", body: "Traffic, deadlines, endless notifications and the same old weekend plans. What if, just for an evening, you could leave all that behind?\n\nA backyard glowing with warm lights, barbecue on the grill, good company and a beautiful beer. You bring yourself. We'll bring the Brazilian spirit.", image: G(28), imageSide: "left", imageSize: "md", bg: "green" } },
        { id: "x7", type: "marquee", data: { text: "Beer ✺ Barbecue ✺ Bossa Nova ✺ ", bg: "maroon" } },
        { id: "x8", type: "cta", data: { title: "Ready for a little escape?", text: "Find the next Solana gathering near you.", button: { label: "See events", href: "events.html" }, bg: "gold" } }
      ]
    },
    {
      id: "pg_contact", slug: "contact", title: "Write to Us", navLabel: "Write to Us", showInNav: true, navOrder: 5, published: true,
      sections: [
        { id: "c1", type: "hero", data: { eyebrow: "Contact", script: "Fala", title: "comigo — talk to us!", subtitle: "Events, bookings, collaborations, trade enquiries or just to say olá.", height: "sm", showArt: true } },
        { id: "c2", type: "contact", data: { title: "Write to us", text: "Drop us a note and we'll get back to you soon.", subjects: ["General hello", "Events & bookings", "Private parties", "Trade & distribution", "Collaborations", "Press"], showInfo: true, showMap: false, bg: "cream" } }
      ]
    }
  ];

  const products = [
    { id: "pr_praia", slug: "praia", name: "Praia", meaning: "Beach", type: "Beer", subtype: "Lager", status: "current", featured: true, sort: 1,
      tagline: "A golden lager for moments that deserve to linger.",
      description: "'Praia' means beach in Portuguese. Solana Praia is a lager crafted for moments that deserve to linger. Pilsner malt and ginseng unite in a light, golden pour, crowned with a persistent white foam and kissed by a soft, gentle bitterness. Ginseng, a treasured botanical steeped in legend, adds an intriguing layer to every sip.\n\nThis potion is an invitation. May time stand still, and may the toast be only the beginning.",
      notes: ["Light & golden", "Pilsner malt", "Ginseng", "Gentle bitterness"], volume: "1L", abv: "", accent: "#4A1E4F",
      images: [P("praia-front.jpg"), P("praia-label.jpg")], published: true },
    { id: "pr_fogo", slug: "fogo", name: "Fogo", meaning: "Fire", type: "Beer", subtype: "IPA", status: "current", featured: true, sort: 2,
      tagline: "A bold, hop-forward Brazilian ale that sets the senses alight.",
      description: "'Fogo' means fire in Portuguese. Solana Fogo is a Brazilian ale that sets the senses alight: a bold, hop-forward twist on the classic cream ale. It pours pale gold, clear to lightly hazy, crowned with a creamy white foam that invites a closer look. With every sip, bright notes of yellow and tropical fruit unfurl, wrapped in a lively burst of hop character. Light, well carbonated and kissed by a subtle bitterness, it is irresistibly balanced and effortlessly drinkable.\n\nPour one on a warm day and let it tempt you, one glass at a time.",
      notes: ["Hop-forward", "Tropical fruit", "Creamy foam", "Easy drinking"], volume: "1L", abv: "", accent: "#D9481C",
      images: [P("fogo-front.jpg"), P("fogo-label.jpg")], published: true },
    { id: "pr_floresta", slug: "floresta", name: "Floresta", meaning: "Forest", type: "Beer", subtype: "Tripel", status: "current", featured: true, sort: 3,
      tagline: "A honey tripel with a sun-kissed amber glow.",
      description: "'Floresta' means forest in Portuguese. Brazilian Honey Tripel 3.0 is a bold reinterpretation of the Belgian tripel, and it knows exactly how to captivate. Brewed with premium honey and a simple malt grist, it pours with a deep, sun-kissed amber glow — a warmth that lingers — and a honeyed sweetness that draws you back for another sip. Its richer hue, a gift from the honey, is the signature of this batch.\n\nTake your time with it, and let each sip tempt you a little more.",
      notes: ["Honey", "Amber glow", "Rich & warming", "Belgian-style"], volume: "1L", abv: "", accent: "#1E5E3A",
      images: [P("floresta-front.jpg"), P("floresta-label.jpg")], published: true },
    { id: "pr_next", slug: "next-pour", name: "The Next Pour", meaning: "Shh…", type: "Beer", subtype: "Seasonal", status: "upcoming", featured: false, sort: 10,
      tagline: "A new story is brewing.", description: "Something new is bubbling away. Watch this space — or write to us to be the first to taste it.",
      notes: ["Coming soon"], volume: "", abv: "", accent: "#E2A33B", launchDate: "", images: [], published: true }
  ];

  const events = [
    { id: "ev_backyard", slug: "backyard-session", title: "Solana Backyard Session", subtitle: "Beer. Barbecue. Bossa Nova.",
      startDate: "2026-12-19", endDate: "2026-12-19", startTime: "18:00", endTime: "23:00",
      location: "Pune, Maharashtra (venue to be announced)", mapsUrl: "", showMap: true,
      description: "SAMPLE EVENT — edit or delete this in the admin.\n\nAn evening of chilled Solana craft beer, churrasco straight off the grill and live Bossa Nova under warm lights. Come for the beer, stay for the experience.",
      cover: "assets/img/gallery/post-13.jpg", gallery: ["assets/img/gallery/post-21.jpg", "assets/img/gallery/post-14.jpg", "assets/img/gallery/post-11.jpg"],
      lineup: [{ time: "18:00", item: "Gates open · first pours" }, { time: "19:00", item: "Fire's lit · churrasco" }, { time: "20:00", item: "Live Bossa Nova & MPB" }],
      price: "", ticketUrl: "", ticketLabel: "RSVP", videoUrl: "", tags: ["Live music", "Churrasco"], cardStyle: "maroon", published: true },
    { id: "ev_sunset", slug: "sunset-bossa", title: "Sunset Bossa Nova Night", subtitle: "A Rio state of mind",
      startDate: "2027-01-09", endDate: "2027-01-09", startTime: "17:30", endTime: "22:30",
      location: "Pune, Maharashtra (venue to be announced)", mapsUrl: "", showMap: true,
      description: "SAMPLE EVENT — edit or delete this in the admin.\n\nA Rio sunset, a gentle Bossa Nova melody, tropical colours and a table full of interesting people. Tomorrow can wait.",
      cover: "assets/img/gallery/post-28.jpg", gallery: [], lineup: [], price: "", ticketUrl: "", ticketLabel: "RSVP", videoUrl: "", tags: ["Sunset", "Bossa Nova"], cardStyle: "plum", published: true }
  ];

  const carousels = [
    { id: "car_moments", name: "Backyard moments", autoplay: true, interval: 4.5, aspect: "16/9", showDots: true, showArrows: true, slides: [
      { image: G(13), title: "Fire's lit", caption: "No shortcuts. No hurry.", link: "" },
      { image: G(21), title: "Live at Solana", caption: "Intimate performances, Brazilian classics.", link: "" },
      { image: G(11), title: "Three beers, three stories", caption: "Which one's yours tonight?", link: "products.html" },
      { image: G(24), title: "Bossa Nova to MPB", caption: "Different language. Same human connection.", link: "" },
      { image: G(28), title: "The Escape", caption: "A Brazilian state of mind.", link: "experience.html" }
    ] }
  ];

  const popups = [
    { id: "pop_welcome", name: "Welcome / join the list", enabled: true, title: "Pull up a chair!", body: "Be first to hear about new pours and backyard gatherings. No spam — just good evenings.",
      image: G(2), imagePosition: "top", collectEmail: true, buttonText: "Count me in", buttonLink: "", dismissText: "Maybe later",
      bgColor: "#FFF9EC", textColor: "#2B1418", accentColor: "#6E1F33", radius: 22, width: "md", position: "center", animation: "zoom",
      trigger: "delay", delay: 8, scroll: 50, frequency: "session", pages: "all", startDate: "", endDate: "" }
  ];

  return { settings, pages, products, events, carousels, popups, media: [], messages: [] };
})();
