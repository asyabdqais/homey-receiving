/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "-apple-system", "sans-serif"],
        heading: ["Plus Jakarta Sans", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        homey: {
          dark: "#18241D",
          forest: "#224E34",
          "forest-hover": "#1A3D28",
          sage: "#8BA682",
          "sage-hover": "#75916C",
          "soft-border": "#E1E4D8",
          "input-border": "#DFE3D6",
          "secondary-border": "#D6DBD0",
          "soft-tint": "#DCE6D5",
          cream: "#F2F3EB",
          surface: "#FFFFFF",
          muted: "#68736B",
          danger: "#B9412C",
          "danger-hover": "#9A3422",
          "danger-tint": "#FCEEEB",
          "danger-border": "#E8BDB5",
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      transitionTimingFunction: {
        homey: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        240: "240ms",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
