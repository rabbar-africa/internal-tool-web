import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { inspectionColors as c, px } from "../colors";
import { PhotoGrid } from "../../shared/PhotoGrid";

// A sibling of the technician notes block: bordered, with the same heading.
const styles = StyleSheet.create({
  section: {
    borderWidth: 1,
    borderColor: c.hair,
    paddingTop: px(14),
    paddingBottom: px(6),
    paddingHorizontal: px(16),
    marginBottom: px(24),
  },
  heading: {
    fontSize: px(11),
    letterSpacing: px(1.1),
    textTransform: "uppercase",
    color: c.inkSoft,
    marginBottom: px(10),
  },
});

export function Photos({ photos }: { photos?: string[] }) {
  if (!photos?.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.heading} minPresenceAhead={160}>
        Photos
      </Text>
      <PhotoGrid photos={photos} />
    </View>
  );
}
