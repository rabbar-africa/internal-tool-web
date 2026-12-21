import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { inspectionColors as c, px } from "../colors";
import { sharedStyles } from "../styles";
import { PhotoGrid } from "../../shared/PhotoGrid";

const styles = StyleSheet.create({
  section: { paddingVertical: px(18), paddingHorizontal: px(24) },
  card: {
    backgroundColor: c.sectionBg,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: px(8),
    paddingTop: px(16),
    paddingBottom: px(8),
    paddingHorizontal: px(20),
  },
});

export function Photos({ photos }: { photos?: string[] }) {
  if (!photos?.length) return null;
  return (
    <View style={styles.section}>
      <Text style={sharedStyles.sectionHeading} minPresenceAhead={160}>
        Photos
      </Text>
      <View style={styles.card}>
        <PhotoGrid photos={photos} />
      </View>
    </View>
  );
}
