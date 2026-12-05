import { AppProvider } from "./providers/AppProvider";
import AppRouter from "./routes";
import { CookieConsentBanner } from "./components/consent/CookieConsentBanner";

function App() {
  return (
    <AppProvider>
      <AppRouter />
      <CookieConsentBanner />
    </AppProvider>
  );
}

export default App;
