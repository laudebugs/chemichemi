import { component$, useStyles$ } from "@builder.io/qwik";
import { QwikCityProvider, RouterOutlet } from "@builder.io/qwik-city";
import styles from "../../../shared/styles.css?inline";
import { RouterHead } from "./components/router-head";

export default component$(() => {
  // Global styles belong to the root component, so Qwik emits them inside <head>.
  useStyles$(styles);

  return (
    <QwikCityProvider>
      <head>
        <meta charset="utf-8" />
        <RouterHead />
      </head>
      <body>
        <RouterOutlet />
      </body>
    </QwikCityProvider>
  );
});
