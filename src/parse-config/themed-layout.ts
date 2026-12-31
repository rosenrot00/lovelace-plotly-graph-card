import { color } from "d3-color";

export const HA_THEME_VARIABLES = [
  "card-background-color",
  "primary-background-color",
  "primary-color",
  "primary-text-color",
  "secondary-text-color",
  "accent-color",
  "error-color",
  "warning-color",
  "success-color",
  "info-color",
  "divider-color",
  "disabled-color",
  "red-color",
  "pink-color",
  "purple-color",
  "deep-purple-color",
  "indigo-color",
  "blue-color",
  "light-blue-color",
  "cyan-color",
  "teal-color",
  "green-color",
  "light-green-color",
  "lime-color",
  "yellow-color",
  "amber-color",
  "orange-color",
  "deep-orange-color",
  "brown-color",
  "light-grey-color",
  "grey-color",
  "dark-grey-color",
  "blue-grey-color",
  "black-color",
  "white-color",
] as const;

type HAThemeColors = Record<(typeof HA_THEME_VARIABLES)[number], string>;

export type HATheme = HAThemeColors & {
  // Resolved from Home Assistant's typography CSS variables (see getCSSVars)
  "font-family": string;
  "font-size": string;
  "font-weight": string;
};

export function readThemeColors(
  styles: Pick<CSSStyleDeclaration, "getPropertyValue">,
): HAThemeColors {
  return Object.fromEntries(
    HA_THEME_VARIABLES.map((name) => [
      name,
      styles.getPropertyValue(`--${name}`).trim(),
    ]),
  ) as HAThemeColors;
}

const themeAxisStyle = {
  tickcolor: "rgba(127,127,127,.3)",
  gridcolor: "rgba(127,127,127,.3)",
  linecolor: "rgba(127,127,127,.3)",
  zerolinecolor: "rgba(127,127,127,.3)",
};

function cardBackground(theme: HATheme, opacity: number): string {
  const card = color(theme["card-background-color"]);
  const background = card?.opacity
    ? card
    : (color(theme["primary-background-color"]) ?? color("white"));
  return background.copy({ opacity }).formatRgb();
}

// Resolve the mode after presets and expressions, leaving ordinary labels alone.
export function applyUnifiedHoverColors(
  layout: Partial<Plotly.Layout>,
  theme: HATheme,
) {
  const template = layout.template?.layout;
  const mode = layout.hovermode ?? template?.hovermode;
  if (mode !== "x unified" && mode !== "y unified") return;

  // Plotly composites transparent backgrounds onto white for unified hover.
  if (
    layout.hoverlabel?.bgcolor == null &&
    template?.hoverlabel?.bgcolor == null
  ) {
    layout.hoverlabel = {
      ...layout.hoverlabel,
      bgcolor: cardBackground(theme, 1),
    };
  }
  const axis = mode === "x unified" ? "xaxis" : "yaxis";
  const spikecolor =
    layout[axis]?.color ??
    template?.[axis]?.color ??
    theme["secondary-text-color"];
  if (
    spikecolor &&
    layout[axis]?.spikecolor == null &&
    template?.[axis]?.spikecolor == null
  ) {
    layout[axis] = { ...layout[axis], spikecolor };
  }
}

export default function getThemedLayout(
  haTheme: HATheme,
): Partial<Plotly.Layout> {
  // Let ha-card paint once. Plotly still uses the RGB for modebar and zoom contrast.
  const background = cardBackground(haTheme, 0);
  return {
    paper_bgcolor: background,
    plot_bgcolor: background,
    font: {
      color: haTheme["secondary-text-color"],
      family: haTheme["font-family"] || undefined,
      size: parseFloat(haTheme["font-size"]) || 12,
      weight: parseInt(haTheme["font-weight"]) || undefined,
    },
    xaxis: { ...themeAxisStyle },
    yaxis: { ...themeAxisStyle },
    ...Object.fromEntries(
      Array.from({ length: 28 }).map((_, i) => [
        `yaxis${i + 2}`,
        { ...themeAxisStyle },
      ]),
    ),
  };
}
