import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatBytes } from '../utils/format';
import { shareReceiptFile } from '../utils/receipt';

export default function ReceiptViewerModal({
  expense,
  receipt,
  loading,
  error,
  colors,
  onClose,
}) {
  const [sharing, setSharing] = useState(false);

  async function handleShare() {
    if (!receipt) return;
    setSharing(true);
    try {
      await shareReceiptFile(receipt);
    } catch (err) {
      Alert.alert('Receipt', err.message || 'Could not share receipt.');
    } finally {
      setSharing(false);
    }
  }

  return (
    <Modal visible={Boolean(expense)} animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {expense?.title || 'Receipt'}
            </Text>
            {receipt && (
              <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                {receipt.fileName} ({formatBytes(receipt.size)})
              </Text>
            )}
          </View>

          {receipt?.dataUrl && (
            <Pressable
              onPress={handleShare}
              disabled={sharing}
              style={[styles.shareBtn, { backgroundColor: colors.accent }]}
            >
              <Ionicons name="share-outline" size={16} color="#ffffff" />
              <Text style={styles.shareText}>{sharing ? 'Opening...' : 'Share / Save'}</Text>
            </Pressable>
          )}

          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.accent} />
              <Text style={[styles.meta, { color: colors.textMuted, marginTop: 10 }]}>
                Loading receipt...
              </Text>
            </View>
          ) : error ? (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
              <Text style={{ color: colors.danger, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : receipt?.mimeType?.startsWith('image/') ? (
            <Image
              source={{ uri: receipt.dataUrl }}
              style={styles.image}
              resizeMode="contain"
            />
          ) : receipt?.mimeType === 'application/pdf' ? (
            <View style={styles.center}>
              <View style={[styles.pdfIcon, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name="document-text-outline" size={44} color={colors.accent} />
              </View>
              <Text style={[styles.pdfName, { color: colors.text }]}>
                {receipt.fileName}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted, marginBottom: 16 }]}>
                PDF Receipt ({formatBytes(receipt.size)})
              </Text>
              <Pressable
                onPress={handleShare}
                disabled={sharing}
                style={[styles.shareBtn, { backgroundColor: colors.accent }]}
              >
                <Ionicons name="open-outline" size={16} color="#ffffff" />
                <Text style={styles.shareText}>Open / Share PDF</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 16, fontWeight: '800' },
  meta: { fontSize: 12 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  shareText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  closeBtn: { padding: 4 },
  body: { flex: 1, padding: 14, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 20 },
  image: { width: '100%', height: '100%' },
  pdfIcon: {
    width: 84,
    height: 84,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  pdfName: { fontSize: 15, fontWeight: '700', marginBottom: 4, textAlign: 'center' },
  errorBox: { borderRadius: 12, padding: 14 },
});
