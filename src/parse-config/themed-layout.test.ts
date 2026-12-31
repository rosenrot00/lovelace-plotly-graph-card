import getThemedLayout, {
  applyUnifiedHoverColors,
  HA_THEME_VARIABLES,
  readThemeColors,
} from "./themed-layout";

describe("Home Assistant theme colors", () => {
  it("reads every supported color from CSS rather than hardcoded defaults", () => {
    const getPropertyValue = vi.fn((name: string) => `  ${name}-value  `);
    const colors = readThemeColors({ getPropertyValue });
    expect(HA_THEME_VARIABLES).toHaveLength(35);
    expect(new Set(HA_THEME_VARIABLES).size).toBe(35);
    expect(HA_THEME_VARIABLES).toEqual(
      expect.arrayContaining([
        "accent-color",
        "error-color",
        "warning-color",
        "success-color",
        "info-color",
        "divider-color",
      ]),
    );
    for (const name of HA_THEME_VARIABLES) {
      expect(getPropertyValue).toHaveBeenCalledWith(`--${name}`);
      expect(colors[name]).toBe(`--${name}-value`);
    }
  });

  it("keeps unset CSS variables empty", () => {
    const colors = readThemeColors({ getPropertyValue: () => "" });
    expect(Object.values(colors).every((color) => color === "")).toBe(true);
  });

  it("reads changed theme values on the next call", () => {
    let blue = "#123456";
    const styles = {
      getPropertyValue: (name: string) => (name === "--blue-color" ? blue : ""),
    };
    const first = readThemeColors(styles);
    blue = "#abcdef";
    expect(readThemeColors(styles)["blue-color"]).toBe("#abcdef");
    expect(first["blue-color"]).toBe("#123456");
  });

  const darkTheme = {
    ...readThemeColors({ getPropertyValue: () => "" }),
    "card-background-color": "rgba(28, 39, 52, 0.4)",
    "secondary-text-color": "#eeeeee",
    "font-family": "Test Sans",
    "font-size": "14px",
    "font-weight": "500",
  };

  it.each([
    ["#1c2734", "rgba(28, 39, 52, 0)"],
    ["rgba(245, 246, 247, 0.4)", "rgba(245, 246, 247, 0)"],
    ["white", "rgba(255, 255, 255, 0)"],
  ])("keeps the RGB of %s without painting it twice", (color, expected) => {
    const layout = getThemedLayout({
      ...darkTheme,
      "card-background-color": color,
    });
    expect(layout.paper_bgcolor).toBe(expected);
    expect(layout.plot_bgcolor).toBe(expected);
    expect(layout.hoverlabel).toBeUndefined();
  });

  it.each(["x unified", "y unified"] as const)(
    "keeps %s readable",
    (hovermode) => {
      const layout = { ...getThemedLayout(darkTheme), hovermode };
      applyUnifiedHoverColors(layout, darkTheme);
      expect(layout.hoverlabel?.bgcolor).toBe("rgb(28, 39, 52)");
      const axis = hovermode === "x unified" ? "xaxis" : "yaxis";
      expect(layout[axis]?.spikecolor).toBe("#eeeeee");
    },
  );

  it("preserves explicit and template colors", () => {
    const layout: Partial<Plotly.Layout> = {
      hovermode: "y unified",
      hoverlabel: { bgcolor: "navy" },
      template: { layout: { yaxis: { spikecolor: "red" } } },
    };
    applyUnifiedHoverColors(layout, darkTheme);
    expect(layout.hoverlabel?.bgcolor).toBe("navy");
    expect(layout.yaxis).toBeUndefined();
  });

  it("leaves ordinary hover colors to Plotly", () => {
    const layout: Partial<Plotly.Layout> = { hovermode: "closest" };
    applyUnifiedHoverColors(layout, darkTheme);
    expect(layout).toEqual({ hovermode: "closest" });
  });

  it("applies themed fonts without changing trace colors", () => {
    const layout = getThemedLayout(darkTheme);
    expect(layout.font?.color).toBe("#eeeeee");
    expect(layout.font?.family).toBe("Test Sans");
    expect(layout.font?.size).toBe(14);
    expect(layout.font?.weight).toBe(500);
    expect(layout.colorway).toBeUndefined();
  });
});
