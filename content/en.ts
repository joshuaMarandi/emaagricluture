/**
 * English dictionary + default site content.
 *
 * Everything under `editable` can be overridden from the admin dashboard
 * (stored in Supabase `site_content`), see lib/content.ts.
 * To add Swahili, copy this file to content/sw.ts and translate the values.
 */
export const en = {
  editable: {
    hero: {
      eyebrow: "Farming · Processing · Exporting",
      title: "From the soil, with care.",
      subtitle:
        "EMA Agriculture farms, processes and exports quality African produce to the world.",
      primaryCta: "Shop Products",
      secondaryCta: "Explore Our Story",
    },
    story: [
      {
        key: "farm",
        label: "Farm",
        title: "We grow it.",
        body: "Fertile Tanzanian land, worked with modern machinery and sustainable practice.",
      },
      {
        key: "harvest",
        label: "Harvest",
        title: "We harvest at the right time.",
        body: "Avocados are hand-picked at peak maturity and crated in the orchard, so quality is locked in from the tree.",
      },
      {
        key: "process",
        label: "Process",
        title: "We process with precision.",
        body: "In our pack-house every fruit is washed, graded and packed to export standard — then loaded straight onto our trucks.",
      },
      {
        key: "export",
        label: "Export",
        title: "We deliver to the world.",
        body: "By air and sea from Tanzania to buyers abroad — and we import what our farmers need.",
      },
      {
        key: "partner",
        label: "Partner",
        title: "We grow together.",
        body: "Farmers, processors, buyers and partners — one connected, trusted value chain.",
      },
    ],
    pillars: [
      {
        key: "agritech",
        title: "Agritech",
        lead: "We use agritech to maximize yields and minimize resource waste.",
        points: [
          { title: "Higher Yields", body: "Higher quality crops with data-driven predictive tools." },
          { title: "Resource Efficiency", body: "Less water, fertilizer and manual labor." },
          { title: "Climate Resilience", body: "Protecting crops from extreme weather anomalies." },
        ],
      },
      {
        key: "sustainable",
        title: "Sustainable Agriculture",
        lead: "We practice sustainable farming to feed our community today without compromising the resources of tomorrow.",
        points: [
          {
            title: "Environmental Health",
            body: "Protecting soil, conserving water and boosting biodiversity — e.g. organic, non-chemical manure.",
          },
          { title: "Economic Profitability", body: "Long-term farm viability and stable incomes." },
          { title: "Social Equity", body: "Fair working conditions and community health." },
        ],
      },
      {
        key: "education",
        title: "Community Education",
        lead: "We believe in growing together.",
        points: [
          {
            title: "Women & Youth",
            body: "Programs that give women and youth the skills and tools to master agritech and sustainable farming.",
          },
          { title: "Lasting Connections", body: "Mentorship and networks that keep growing after the training ends." },
        ],
      },
    ],
    // PLACEHOLDER numbers: replace with verified figures before launch.
    stats: [
      { value: "500+", label: "Hectares farmed" },
      { value: "1,200", label: "Partner farmers" },
      { value: "12", label: "Export markets" },
      { value: "300+", label: "Women & youth trained" },
    ],
    // PLACEHOLDER testimonials: replace with real, attributable quotes (with permission) before launch.
    testimonials: [
      {
        quote:
          "Consistent grading and on-time shipments. EMA's avocados arrive exactly to spec, container after container.",
        name: "Procurement Lead",
        org: "European fresh-produce importer",
      },
      {
        quote:
          "The training changed how I farm. I use less water and my harvest is bigger than ever.",
        name: "Programme graduate",
        org: "Morogoro region",
      },
      {
        quote: "A partner that understands both the farm and the market. That is rare.",
        name: "Managing Director",
        org: "Regional logistics partner",
      },
    ],
    cta: {
      title: "Bring Tanzanian quality to your table — or your market.",
      body: "Shop our processed products online, or talk to us about wholesale and export.",
    },
  },

  ui: {
    skipToContent: "Skip to content",
    skip3d: "Skip 3D story",
    menu: "Menu",
    close: "Close",
    cart: "Cart",
    shop: "Shop",
    addToCart: "Add to cart",
    outOfStock: "Out of stock",
    inStock: "In stock",
    checkout: "Checkout",
    continueShopping: "Continue shopping",
    search: "Search products",
    allCategories: "All categories",
    whatsapp: "Chat on WhatsApp",
    loading3d: "Preparing the farm…",
  },

  about: {
    intro:
      "EMA AGRICULTURE LTD is a Tanzanian agriculture and agribusiness company committed to producing and supplying high quality agricultural products to local and international markets.",
    partner:
      "We partner with local farmers and communities, applying sustainable farming practices from our fertile lands to your table.",
    mission:
      "To produce and supply high quality agricultural products that improve lives and create lasting value.",
    vision: "To be a leading and trusted agribusiness company in Africa and beyond.",
    values: [
      { title: "Quality", body: "We deliver premium products you can trust." },
      { title: "Sustainability", body: "We farm responsibly for a better tomorrow." },
      { title: "Partnership", body: "We grow together for mutual success." },
    ],
    why: [
      "High quality products",
      "Sustainable and ethical sourcing",
      "Reliable supply and on-time delivery",
      "Competitive prices",
      "Custom solutions to meet your market needs",
    ],
    process: [
      { title: "Sourcing", body: "We work with trusted farmers." },
      { title: "Harvesting", body: "We harvest at the right time." },
      { title: "Processing", body: "We ensure quality and safety." },
      { title: "Delivery", body: "We deliver fresh to your market." },
    ],
    commitment:
      "We are committed to quality, food safety, environmental care and building long-term partnerships with our clients.",
  },
};

export type Dictionary = typeof en;
export type EditableContent = Dictionary["editable"];
