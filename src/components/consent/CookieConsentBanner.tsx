import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Box, Button, Flex, Grid, Link, Text } from "@chakra-ui/react";
import {
  clearTrackingCookies,
  OPEN_SETTINGS_EVENT,
  readConsent,
  saveConsent,
  subscribeConsent,
} from "@/lib/consent";
import { loadMetaPixel, pixelEnabled, revokeMetaPixel } from "@/lib/meta-pixel";
import { PRIVACY_URL } from "@/shared/constants/legal";
import { syncAdConsent } from "@/lib/ad-consent-sync";

/**
 * Cookie banner for the web app, and the only place the Meta Pixel is
 * loaded. Shares its choice with rabbar.africa (a cookie on .rabbar.africa),
 * so someone who already chose on the landing site isn't asked again.
 *
 * Nothing loads until Accept. "Cookie settings" (Sign-in & security, and the
 * sign-in pages) reopens it; declining after accepting revokes consent,
 * deletes the tracking cookies and reloads the page so the Pixel stops.
 */
export function CookieConsentBanner() {
  const choice = useSyncExternalStore(subscribeConsent, readConsent);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const reopen = () => setSettingsOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  // Load the Pixel once consent is given, now or on an earlier visit, and
  // keep the API's copy of the choice (for server-side events) in step.
  useEffect(() => {
    if (choice === "accepted") loadMetaPixel();
    syncAdConsent(choice);
    if (choice !== "accepted") return;
    // The Pixel sets _fbp a moment after loading: report it once it exists.
    const later = window.setTimeout(() => syncAdConsent(choice), 4000);
    return () => window.clearTimeout(later);
  }, [choice]);

  const accept = useCallback(() => {
    saveConsent("accepted");
    setSettingsOpen(false);
  }, []);

  const decline = useCallback(() => {
    const hadAccepted = choice === "accepted";
    saveConsent("declined");
    setSettingsOpen(false);
    if (hadAccepted) {
      revokeMetaPixel();
      clearTrackingCookies();
      window.location.reload();
    }
  }, [choice]);

  // Nothing to ask about when no tracker is configured.
  if (!pixelEnabled()) return null;
  if (!(choice === null || settingsOpen)) return null;

  return <Banner onAccept={accept} onDecline={decline} />;
}

function Banner({
  onAccept,
  onDecline,
}: {
  onAccept: () => void;
  onDecline: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  // The banner floats over the bottom of the page, where signup's "Create
  // account" button is. Leave its height free below the page, so everything
  // can be scrolled clear of it.
  useEffect(() => {
    const banner = ref.current;
    if (!banner) return;
    const observer = new ResizeObserver(() => setHeight(banner.offsetHeight));
    observer.observe(banner);

    // Moving to the next field can land on one behind the banner: the browser
    // thinks it's in view. Scroll it clear.
    const keepFieldClear = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("input, textarea, select")) return;
      const covered =
        target.getBoundingClientRect().bottom -
        banner.getBoundingClientRect().top;
      if (covered > 0) window.scrollBy({ top: covered + 16 });
    };
    document.addEventListener("focusin", keepFieldClear);
    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", keepFieldClear);
    };
  }, []);

  return (
    <>
      <Box aria-hidden h={`${height}px`} />
      <Box
        ref={ref}
        role="region"
        aria-label="Cookie choice"
        position="fixed"
        insetX="0"
        bottom="0"
        zIndex="toast"
        px="4"
        pb={{ base: "4", sm: "6" }}
      >
        <Box
          maxW="3xl"
          mx="auto"
          bg="white"
          borderWidth="1px"
          borderColor="gray.100"
          rounded="2xl"
          shadow="2xl"
          p={{ base: "4", sm: "6" }}
        >
          <Text fontWeight="600" color="primary.500">
            Can we use cookies for analytics and ads?
          </Text>
          <Text
            mt="1"
            fontSize={{ base: "xs", sm: "sm" }}
            color="gray.400"
            lineHeight="1.6"
          >
            With your permission, Google Analytics, Google Ads and the Meta
            Pixel set cookies to count visits and measure our adverts on Google,
            Facebook and Instagram. Nothing is set unless you accept, and the
            app works either way. You can change your mind at any time from
            “Cookie settings”. See our{" "}
            <Link
              href={`${PRIVACY_URL}#cookies`}
              target="_blank"
              rel="noopener noreferrer"
              color="primary.300"
              fontWeight="600"
              textDecoration="underline"
            >
              Privacy Policy
            </Link>
            .
          </Text>
          {/* Equal buttons: declining is as easy as accepting. */}
          <Flex mt={{ base: "3", sm: "5" }}>
            <Grid
              templateColumns="1fr 1fr"
              gap="3"
              w={{ base: "full", sm: "sm" }}
            >
              <Button variant="outline" onClick={onDecline}>
                Decline
              </Button>
              <Button variant="primary" onClick={onAccept}>
                Accept
              </Button>
            </Grid>
          </Flex>
        </Box>
      </Box>
    </>
  );
}
