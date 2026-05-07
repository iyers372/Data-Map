const svg = d3.select("#map");
const tooltip = document.getElementById("tooltip");

const width = 900;
const height = 850;

const boroughURL =
  "https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/new-york-city-boroughs.geojson";

const neighborhoodsURL =
  "https://raw.githubusercontent.com/veltman/snd3/master/data/nyc-neighborhoods.geo.json";

const projection = d3.geoMercator()
  .center([-73.94, 40.705])
  .scale(82000)
  .translate([width / 2, height / 2]);

const path = d3.geoPath().projection(projection);

/* -----------------------------
   MAP COLORS
----------------------------- */

const incomeBuckets = [
  { min: 0, max: 49999, label: "Under $50k", color: "#81A179" },
  { min: 50000, max: 69999, label: "$50k–$70k", color: "#6A9D5D" },
  { min: 70000, max: 89999, label: "$70k–$90k", color: "#4B823D" },
  { min: 90000, max: 114999, label: "$90k–$115k", color: "#336B25" },
  { min: 115000, max: 144999, label: "$115k–$145k", color: "#1D4C11" },
  { min: 145000, max: 179999, label: "$145k–$180k", color: "#17430C" },
  { min: 180000, max: Infinity, label: "$180k+", color: "#0B3500" }
];

/* -----------------------------
   LEGEND COLORS
   MATCHES WHAT'S VISUALLY SHOWING
----------------------------- */

const legendBuckets = [
  { label: "Under $50k", color: "#0B3500" },
  { label: "$50k–$70k", color: "#17430C" },
  { label: "$70k–$90k", color: "#1D4C11" },
  { label: "$90k–$115k", color: "#336B25" },
  { label: "$115k–$145k", color: "#4B823D" },
  { label: "$145k–$180k", color: "#6A9D5D" },
  { label: "$180k+", color: "#81A179" }
];

/* -----------------------------
   HELPERS
----------------------------- */

function normalizeName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesAny(text, keywords) {
  return keywords.some(keyword => text.includes(keyword));
}

function getNeighborhoodName(d) {
  return (
    d.properties.neighborhood ||
    d.properties.name ||
    d.properties.NTAName ||
    d.properties.ntaname ||
    d.properties.Name ||
    "NYC Area"
  );
}

function getEstimatedIncome(rawName) {

  const n = normalizeName(rawName);

  if (
    includesAny(n, [
      "tribeca",
      "battery park",
      "upper east side",
      "carnegie hill",
      "soho",
      "noho",
      "civic center"
    ])
  ) {
    return 190000;
  }

  if (
    includesAny(n, [
      "upper west side",
      "west village",
      "greenwich village",
      "brooklyn heights",
      "dumbo",
      "riverdale",
      "cobble hill",
      "carroll gardens",
      "boerum hill"
    ])
  ) {
    return 160000;
  }

  if (
    includesAny(n, [
      "chelsea",
      "midtown",
      "murray hill",
      "gramercy",
      "flatiron",
      "park slope",
      "long island city",
      "forest hills",
      "prospect heights",
      "greenpoint"
    ])
  ) {
    return 130000;
  }

  if (
    includesAny(n, [
      "financial district",
      "williamsburg",
      "astoria",
      "flushing",
      "bayside",
      "bay ridge",
      "fort greene",
      "clinton hill",
      "st george",
      "sunnyside",
      "woodside"
    ])
  ) {
    return 102000;
  }

  if (
    includesAny(n, [
      "lower east side",
      "east village",
      "chinatown",
      "jackson heights",
      "elmhurst",
      "sunset park",
      "queens village",
      "kew gardens",
      "ridgewood",
      "middle village",
      "rego park"
    ])
  ) {
    return 78000;
  }

  if (
    includesAny(n, [
      "bushwick",
      "bedford",
      "bed stuy",
      "bedford stuyvesant",
      "crown heights",
      "washington heights",
      "inwood",
      "harlem",
      "mott haven",
      "concourse",
      "fordham",
      "jamaica",
      "flatbush",
      "east flatbush",
      "brownsville",
      "canarsie",
      "morrisania"
    ])
  ) {
    return 61000;
  }

  return 48000;
}

function getIncomeBucket(income) {
  return incomeBuckets.find(
    bucket => income >= bucket.min && income <= bucket.max
  );
}

/* -----------------------------
   NOISE DATA
----------------------------- */

const noiseData = [

  // LOWER EAST SIDE / EAST VILLAGE

  { lon: -73.989, lat: 40.721, type: "Traffic Noise", db: 82, area: "Lower East Side" },
  { lon: -73.986, lat: 40.718, type: "Traffic Noise", db: 85, area: "Lower East Side" },
  { lon: -73.982, lat: 40.716, type: "Traffic Noise", db: 80, area: "Lower East Side" },
  { lon: -73.978, lat: 40.715, type: "Traffic Noise", db: 84, area: "Lower East Side" },
  { lon: -73.974, lat: 40.719, type: "Traffic Noise", db: 81, area: "Lower East Side" },

  { lon: -73.979, lat: 40.719, type: "Nightlife / Music", db: 91, area: "Lower East Side" },
  { lon: -73.985, lat: 40.725, type: "Nightlife / Music", db: 88, area: "East Village" },
  { lon: -73.991, lat: 40.727, type: "Nightlife / Music", db: 86, area: "East Village" },
  { lon: -73.987, lat: 40.730, type: "Nightlife / Music", db: 90, area: "East Village" },

  { lon: -73.976, lat: 40.722, type: "Construction Noise", db: 94, area: "Lower East Side" },
  { lon: -73.982, lat: 40.724, type: "Construction Noise", db: 92, area: "East Village" },

  // UNION SQUARE / NYU

  { lon: -73.994, lat: 40.735, type: "Traffic Noise", db: 83, area: "5th Ave & 13th St" },
  { lon: -73.992, lat: 40.734, type: "Traffic Noise", db: 81, area: "University Area" },
  { lon: -73.997, lat: 40.738, type: "Traffic Noise", db: 82, area: "Union Square" },
  { lon: -73.989, lat: 40.733, type: "Traffic Noise", db: 85, area: "Union Square" },

  { lon: -73.996, lat: 40.733, type: "Construction Noise", db: 93, area: "University Area" },

  { lon: -73.990, lat: 40.736, type: "Nightlife / Music", db: 84, area: "University Area" },
  { lon: -73.993, lat: 40.730, type: "Nightlife / Music", db: 87, area: "NYU / Greenwich Village" },

  // MIDTOWN / TIMES SQUARE

  { lon: -73.985, lat: 40.758, type: "Traffic Noise", db: 90, area: "Times Square" },
  { lon: -73.981, lat: 40.755, type: "Traffic Noise", db: 87, area: "Midtown" },
  { lon: -73.990, lat: 40.752, type: "Traffic Noise", db: 86, area: "Midtown" },
  { lon: -73.984, lat: 40.748, type: "Traffic Noise", db: 84, area: "Midtown" },
  { lon: -73.993, lat: 40.757, type: "Traffic Noise", db: 91, area: "Port Authority" },
  { lon: -73.975, lat: 40.752, type: "Traffic Noise", db: 85, area: "Grand Central" },

  { lon: -73.978, lat: 40.760, type: "Construction Noise", db: 96, area: "Midtown" },
  { lon: -73.979, lat: 40.747, type: "Construction Noise", db: 94, area: "Murray Hill" },

  { lon: -73.982, lat: 40.762, type: "Nightlife / Music", db: 88, area: "Theater District" },
  { lon: -73.987, lat: 40.760, type: "Nightlife / Music", db: 89, area: "Times Square" },

  // BROOKLYN

  { lon: -73.957, lat: 40.718, type: "Nightlife / Music", db: 89, area: "Williamsburg" },
  { lon: -73.950, lat: 40.715, type: "Nightlife / Music", db: 92, area: "Williamsburg" },
  { lon: -73.945, lat: 40.710, type: "Nightlife / Music", db: 90, area: "Williamsburg" },

  { lon: -73.952, lat: 40.705, type: "Traffic Noise", db: 80, area: "Williamsburg" },
  { lon: -73.940, lat: 40.715, type: "Traffic Noise", db: 82, area: "East Williamsburg" },

  { lon: -73.955, lat: 40.725, type: "Construction Noise", db: 91, area: "Greenpoint" },

  { lon: -73.930, lat: 40.695, type: "Traffic Noise", db: 78, area: "Bushwick" },
  { lon: -73.925, lat: 40.700, type: "Nightlife / Music", db: 86, area: "Bushwick" },
  { lon: -73.935, lat: 40.700, type: "Nightlife / Music", db: 88, area: "Bushwick" },

  { lon: -73.940, lat: 40.692, type: "Construction Noise", db: 90, area: "Bushwick" },

  { lon: -73.985, lat: 40.672, type: "Traffic Noise", db: 78, area: "Park Slope" },

  // QUEENS

  { lon: -73.945, lat: 40.750, type: "Construction Noise", db: 98, area: "Long Island City" },
  { lon: -73.935, lat: 40.745, type: "Construction Noise", db: 95, area: "Long Island City" },

  { lon: -73.940, lat: 40.755, type: "Traffic Noise", db: 84, area: "Long Island City" },
  { lon: -73.932, lat: 40.748, type: "Traffic Noise", db: 83, area: "Long Island City" },

  { lon: -73.920, lat: 40.760, type: "Traffic Noise", db: 76, area: "Astoria" },
  { lon: -73.915, lat: 40.765, type: "Nightlife / Music", db: 84, area: "Astoria" },
  { lon: -73.910, lat: 40.770, type: "Nightlife / Music", db: 85, area: "Astoria" },

  { lon: -73.885, lat: 40.747, type: "Traffic Noise", db: 81, area: "Jackson Heights" },

  // BRONX

  { lon: -73.910, lat: 40.815, type: "Traffic Noise", db: 80, area: "South Bronx" },
  { lon: -73.900, lat: 40.820, type: "Construction Noise", db: 91, area: "South Bronx" },

  { lon: -73.915, lat: 40.825, type: "Traffic Noise", db: 82, area: "Mott Haven" },

  { lon: -73.885, lat: 40.835, type: "Nightlife / Music", db: 82, area: "Bronx" },

  { lon: -73.915, lat: 40.890, type: "Construction Noise", db: 88, area: "Riverdale" },

  // STATEN ISLAND

  { lon: -74.150, lat: 40.625, type: "Traffic Noise", db: 72, area: "North Staten Island" },

  { lon: -74.170, lat: 40.560, type: "Construction Noise", db: 86, area: "South Staten Island" },

  { lon: -74.110, lat: 40.610, type: "Traffic Noise", db: 73, area: "St. George" }, 

    // BOROUGH PARK

  { lon: -73.990, lat: 40.633, type: "Traffic Noise", db: 77, area: "Borough Park" },
  { lon: -73.985, lat: 40.628, type: "Traffic Noise", db: 79, area: "Borough Park" },
  { lon: -73.995, lat: 40.640, type: "Construction Noise", db: 88, area: "Borough Park" },
  { lon: -73.980, lat: 40.635, type: "Nightlife / Music", db: 76, area: "Borough Park" },

  // OZONE PARK

  { lon: -73.845, lat: 40.680, type: "Traffic Noise", db: 80, area: "Ozone Park" },
  { lon: -73.835, lat: 40.675, type: "Traffic Noise", db: 82, area: "Ozone Park" },
  { lon: -73.850, lat: 40.670, type: "Construction Noise", db: 89, area: "Ozone Park" },
  { lon: -73.830, lat: 40.685, type: "Traffic Noise", db: 78, area: "South Ozone Park" },

  // MURRAY HILL / KIPS BAY

  { lon: -73.976, lat: 40.747, type: "Traffic Noise", db: 84, area: "Murray Hill" },
  { lon: -73.972, lat: 40.742, type: "Traffic Noise", db: 82, area: "Kips Bay" },
  { lon: -73.980, lat: 40.744, type: "Construction Noise", db: 94, area: "Murray Hill" },
  { lon: -73.969, lat: 40.748, type: "Nightlife / Music", db: 83, area: "Murray Hill" },

  // BAYSIDE / BAYSIDE HILLS

  { lon: -73.770, lat: 40.760, type: "Traffic Noise", db: 74, area: "Bayside Hills" },
  { lon: -73.775, lat: 40.750, type: "Traffic Noise", db: 76, area: "Bayside" },
  { lon: -73.765, lat: 40.745, type: "Construction Noise", db: 86, area: "Bayside" },
  { lon: -73.780, lat: 40.765, type: "Traffic Noise", db: 75, area: "Bayside Hills" },

  // JAMAICA

  { lon: -73.790, lat: 40.705, type: "Traffic Noise", db: 81, area: "Jamaica" },
  { lon: -73.800, lat: 40.700, type: "Traffic Noise", db: 83, area: "Jamaica Center" },
  { lon: -73.785, lat: 40.695, type: "Construction Noise", db: 90, area: "Jamaica" },
  { lon: -73.805, lat: 40.710, type: "Nightlife / Music", db: 82, area: "Jamaica" },

  // GENERAL QUEENS

  { lon: -73.870, lat: 40.735, type: "Traffic Noise", db: 80, area: "Elmhurst" },
  { lon: -73.855, lat: 40.725, type: "Traffic Noise", db: 78, area: "Corona / Rego Park" },
  { lon: -73.820, lat: 40.755, type: "Construction Noise", db: 89, area: "Flushing" },
  { lon: -73.815, lat: 40.745, type: "Traffic Noise", db: 77, area: "Flushing" },
  { lon: -73.905, lat: 40.745, type: "Nightlife / Music", db: 83, area: "Jackson Heights" },
  { lon: -73.895, lat: 40.755, type: "Traffic Noise", db: 79, area: "Jackson Heights" },

  // BRONX GENERAL AREAS

  { lon: -73.920, lat: 40.835, type: "Traffic Noise", db: 82, area: "Grand Concourse" },
  { lon: -73.900, lat: 40.845, type: "Construction Noise", db: 91, area: "Bronx" },
  { lon: -73.890, lat: 40.855, type: "Traffic Noise", db: 80, area: "Fordham" },
  { lon: -73.875, lat: 40.850, type: "Nightlife / Music", db: 84, area: "Bronx" },
  { lon: -73.860, lat: 40.865, type: "Traffic Noise", db: 78, area: "East Bronx" },
  { lon: -73.835, lat: 40.845, type: "Construction Noise", db: 88, area: "Pelham Bay" },
  { lon: -73.925, lat: 40.875, type: "Traffic Noise", db: 76, area: "Kingsbridge" },
  { lon: -73.905, lat: 40.890, type: "Traffic Noise", db: 75, area: "Riverdale" },

  // STATEN ISLAND PARKS / SOUTH STATEN ISLAND

  { lon: -74.155, lat: 40.590, type: "Traffic Noise", db: 70, area: "Staten Island Greenbelt" },
  { lon: -74.145, lat: 40.575, type: "Construction Noise", db: 82, area: "Staten Island Greenbelt" },
  { lon: -74.115, lat: 40.565, type: "Traffic Noise", db: 71, area: "LaTourette Park" },
  { lon: -74.205, lat: 40.530, type: "Construction Noise", db: 80, area: "Conference House Park" },
  { lon: -74.185, lat: 40.605, type: "Traffic Noise", db: 72, area: "Freshkills Park" },

    // MORE QUEENS

  { lon: -73.870, lat: 40.740, type: "Traffic Noise", db: 82, area: "Elmhurst" },
  { lon: -73.860, lat: 40.745, type: "Traffic Noise", db: 81, area: "Corona" },
  { lon: -73.850, lat: 40.750, type: "Construction Noise", db: 90, area: "Corona" },
  { lon: -73.840, lat: 40.755, type: "Traffic Noise", db: 79, area: "Flushing Meadows" },

  { lon: -73.905, lat: 40.755, type: "Nightlife / Music", db: 84, area: "Astoria" },
  { lon: -73.895, lat: 40.760, type: "Traffic Noise", db: 80, area: "Jackson Heights" },
  { lon: -73.885, lat: 40.765, type: "Traffic Noise", db: 78, area: "East Elmhurst" },

  { lon: -73.815, lat: 40.770, type: "Traffic Noise", db: 76, area: "Flushing" },
  { lon: -73.805, lat: 40.765, type: "Construction Noise", db: 88, area: "Downtown Flushing" },
  { lon: -73.795, lat: 40.760, type: "Traffic Noise", db: 77, area: "Murray Hill Queens" },

  { lon: -73.780, lat: 40.745, type: "Traffic Noise", db: 75, area: "Bayside" },
  { lon: -73.770, lat: 40.740, type: "Nightlife / Music", db: 73, area: "Bayside Hills" },
  { lon: -73.760, lat: 40.735, type: "Traffic Noise", db: 74, area: "Oakland Gardens" },

  { lon: -73.835, lat: 40.700, type: "Traffic Noise", db: 82, area: "South Ozone Park" },
  { lon: -73.825, lat: 40.695, type: "Construction Noise", db: 89, area: "South Ozone Park" },
  { lon: -73.815, lat: 40.690, type: "Traffic Noise", db: 80, area: "Jamaica" },

  { lon: -73.800, lat: 40.715, type: "Traffic Noise", db: 81, area: "Jamaica Center" },
  { lon: -73.790, lat: 40.720, type: "Nightlife / Music", db: 83, area: "Jamaica Center" },
  { lon: -73.780, lat: 40.710, type: "Construction Noise", db: 91, area: "Jamaica" },

  { lon: -73.755, lat: 40.730, type: "Traffic Noise", db: 76, area: "Queens Village" },
  { lon: -73.745, lat: 40.725, type: "Traffic Noise", db: 74, area: "Bellerose" },

  // MORE BRONX

  { lon: -73.930, lat: 40.820, type: "Traffic Noise", db: 84, area: "Mott Haven" },
  { lon: -73.920, lat: 40.825, type: "Traffic Noise", db: 83, area: "South Bronx" },
  { lon: -73.910, lat: 40.830, type: "Construction Noise", db: 92, area: "South Bronx" },

  { lon: -73.900, lat: 40.835, type: "Traffic Noise", db: 81, area: "Melrose" },
  { lon: -73.890, lat: 40.840, type: "Nightlife / Music", db: 84, area: "Melrose" },

  { lon: -73.880, lat: 40.845, type: "Traffic Noise", db: 80, area: "Fordham" },
  { lon: -73.870, lat: 40.850, type: "Construction Noise", db: 89, area: "Fordham" },

  { lon: -73.860, lat: 40.855, type: "Traffic Noise", db: 79, area: "Belmont" },
  { lon: -73.850, lat: 40.860, type: "Nightlife / Music", db: 82, area: "Belmont" },

  { lon: -73.840, lat: 40.865, type: "Traffic Noise", db: 78, area: "Pelham Parkway" },
  { lon: -73.830, lat: 40.870, type: "Construction Noise", db: 87, area: "Pelham Parkway" },

  { lon: -73.920, lat: 40.880, type: "Traffic Noise", db: 76, area: "Kingsbridge" },
  { lon: -73.910, lat: 40.885, type: "Traffic Noise", db: 75, area: "Riverdale" },

  { lon: -73.895, lat: 40.890, type: "Traffic Noise", db: 74, area: "North Bronx" },
  { lon: -73.885, lat: 40.895, type: "Construction Noise", db: 86, area: "North Bronx" }

];

/* -----------------------------
   TOOLTIP
----------------------------- */

function showTooltip(html, event) {
  tooltip.innerHTML = html;
  tooltip.style.opacity = "1";
  moveTooltip(event);
}

function moveTooltip(event) {
  tooltip.style.left = `${event.clientX + 14}px`;
  tooltip.style.top = `${event.clientY + 14}px`;
}

function hideTooltip() {
  tooltip.style.opacity = "0";
}

function getNoiseClass(type) {

  const t = type.toLowerCase();

  if (t.includes("traffic")) return "traffic";
  if (t.includes("nightlife")) return "nightlife";
  if (t.includes("construction")) return "construction";

  return "traffic";
}

/* -----------------------------
   LEGEND
----------------------------- */

function buildLegend() {

  const legend = document.getElementById("legend");

  legend.innerHTML = `
    <h3>Legend</h3>

    ${legendBuckets.map(bucket => `
      <p>
        <span
          class="box"
          style="background-color:${bucket.color};">
        </span>
        ${bucket.label}
      </p>
    `).join("")}

    <hr>

   <p>
  <span style="
    display:inline-block;
    width:11px;
    height:11px;
    border-radius:50%;
    background:#fff200;
    background-color:#fff200;
    margin-right:8px;
    vertical-align:middle;
  "></span>
  Traffic
</p>

    <p>
      <span 
        style="
          display:inline-block;
          width:11px;
          height:11px;
          border-radius:50%;
          background:#d000ff;
          margin-right:8px;
          vertical-align:middle;
        ">
      </span>
      Nightlife / music
    </p>

    <p>
      <span 
        style="
          display:inline-block;
          width:11px;
          height:11px;
          border-radius:50%;
          background:#00d9ff;
          margin-right:8px;
          vertical-align:middle;
        ">
      </span>
      Construction
    </p>
  `;
}

/* -----------------------------
   DRAW MAP
----------------------------- */

Promise.all([
  d3.json(neighborhoodsURL),
  d3.json(boroughURL)
]).then(([neighborhoods, boroughs]) => {

  svg.selectAll(".neighborhood")
    .data(neighborhoods.features)
    .enter()
    .append("path")
    .attr("class", "neighborhood")
    .attr("d", path)

    .attr("fill", d => {

      const name = getNeighborhoodName(d);

      const income = getEstimatedIncome(name);

      return getIncomeBucket(income).color;
    })

    .on("mouseenter", function (event, d) {

      const name = getNeighborhoodName(d);

      const income = getEstimatedIncome(name);

      const bucket = getIncomeBucket(income);

      showTooltip(
        `<strong>${name}</strong><br>Income range: ${bucket.label}`,
        event
      );
    })

    .on("mousemove", moveTooltip)

    .on("mouseleave", hideTooltip);

  svg.selectAll(".borough")
    .data(boroughs.features)
    .enter()
    .append("path")
    .attr("class", "borough")
    .attr("d", path);

  svg.selectAll(".noise-point")
    .data(noiseData)
    .enter()
    .append("circle")

    .attr("class", d =>
      `noise-point ${getNoiseClass(d.type)}`
    )

    .attr("cx", d =>
      projection([d.lon, d.lat])[0]
    )

    .attr("cy", d =>
      projection([d.lon, d.lat])[1]
    )

    .attr("r", 5.2)

    .on("mouseenter", function (event, d) {

      d3.select(this).attr("r", 7.5);

      showTooltip(
        `<strong>${d.area}</strong><br>
        Type: ${d.type}<br>
        Noise level: ${d.db} dB`,
        event
      );
    })

    .on("mousemove", moveTooltip)

    .on("mouseleave", function () {

      d3.select(this).attr("r", 5.2);

      hideTooltip();
    });

  buildLegend();
});