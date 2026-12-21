import { Image, StyleSheet, View } from "@react-pdf/renderer";
import { pdfImage } from "@/utils/pdf-image";
import { photoForPdf } from "@/utils/photo-url";

const COLUMNS = 3;

const styles = StyleSheet.create({
  row: { flexDirection: "row", marginBottom: 8 },
  cell: { flex: 1 },
  gap: { width: 8 },
  photo: { width: "100%", height: 150, objectFit: "cover", borderRadius: 3 },
});

/**
 * The inspection's photos, three to a row. A row never splits across pages,
 * so no photo is cut in half.
 */
export function PhotoGrid({ photos }: { photos: string[] }) {
  const rows: string[][] = [];
  for (let i = 0; i < photos.length; i += COLUMNS) {
    rows.push(photos.slice(i, i + COLUMNS));
  }
  return (
    <>
      {rows.map((row, r) => (
        <View key={r} style={styles.row} wrap={false}>
          {Array.from({ length: COLUMNS }, (_, i) => (
            <View key={i} style={{ flexDirection: "row", flex: 1 }}>
              {i > 0 && <View style={styles.gap} />}
              <View style={styles.cell}>
                {row[i] ? (
                  <Image
                    src={pdfImage(photoForPdf(row[i]))}
                    style={styles.photo}
                  />
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ))}
    </>
  );
}
