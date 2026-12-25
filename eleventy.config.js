export default function (eleventyConfig) {
  // Passthrough static assets (CSS, JS, self-hosted fonts, normalized images, favicons)
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // Preserve G1 legacy public URLs verbatim + German Lebenslauf PDF
  eleventyConfig.addPassthroughCopy({
    "Assets/Resume/Mahmoud_Elmahdy_Data_Analyst_Resume.pdf":
      "Assets/Resume/Mahmoud_Elmahdy_Data_Analyst.pdf",
    "Assets/Resume/Mahmoud_Elmahdy_Lebenslauf_DE.pdf":
      "Assets/Resume/Mahmoud_Elmahdy_Lebenslauf_DE.pdf",
    "Assets/Images/Logo/1.png": "Assets/Images/Logo/1.png",
    "Assets/Images/Logo/tap-icon.png": "Assets/Images/Logo/tap-icon.png",
  });

  // Watch CSS & JS for live reload during dev
  eleventyConfig.addWatchTarget("src/assets/css/");
  eleventyConfig.addWatchTarget("src/assets/js/");

  // Filters
  eleventyConfig.addFilter("featuredProjects", (projects) => {
    if (!Array.isArray(projects)) return [];
    return projects
      .filter((p) => p.featured === true && p.ready !== false)
      .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
  });

  eleventyConfig.addFilter("moreProjects", (projects) => {
    if (!Array.isArray(projects)) return [];
    return projects.filter((p) => p.featured !== true && p.ready !== false);
  });

  eleventyConfig.addFilter("featuredCaseStudies", (projects) => {
    if (!Array.isArray(projects)) return [];
    return projects
      .filter((p) => p.featured === true && p.ready !== false)
      .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
  });

  eleventyConfig.addFilter("readyProjects", (projects) => {
    if (!Array.isArray(projects)) return [];
    return projects.filter((p) => p.ready !== false);
  });

  eleventyConfig.addShortcode("currentYear", () => String(new Date().getFullYear()));
  eleventyConfig.addGlobalData("buildVersion", () => String(Date.now()));

  // Strip HTML comments from built output (preserving conditional comments if any)
  eleventyConfig.addTransform("stripHtmlComments", (content, outputPath) => {
    if (outputPath && outputPath.endsWith(".html")) {
      return content.replace(/<!--(?!\[if\b)[\s\S]*?-->/g, "");
    }
    return content;
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    templateFormats: ["njk", "html", "md"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
