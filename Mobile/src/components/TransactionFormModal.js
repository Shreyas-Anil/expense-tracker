import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../constants/categories';
import { formatBytes, formatDate, toLocalDateInput } from '../utils/format';
import {
  pickReceiptFromCamera,
  pickReceiptFromDocuments,
  pickReceiptFromGallery,
} from '../utils/receipt';

const HIDE_RECEIPT_KEY = 'mobile_hide_receipt_upload';

export default function TransactionFormModal({
  visible,
  colors,
  editingItem,
  forceShowReceipt,
  saving,
  onClose,
  onSubmit,
  onViewExistingReceipt,
}) {
  const [type, setType] = useState('expense');
  const [dateStr, setDateStr] = useState(toLocalDateInput());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState('');
  const [newReceipt, setNewReceipt] = useState(null);
  const [removeExistingReceipt, setRemoveExistingReceipt] = useState(false);
  const [hideReceipt, setHideReceipt] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setError('');
    setNewReceipt(null);
    setRemoveExistingReceipt(false);
    setShowDatePicker(false);

    if (editingItem) {
      const nextType = editingItem.type === 'income' ? 'income' : 'expense';
      setType(nextType);
      setDateStr(
        editingItem.date
          ? new Date(editingItem.date).toISOString().split('T')[0]
          : toLocalDateInput()
      );
      setTitle(editingItem.title || '');
      setAmount(String(editingItem.amount ?? ''));
      setCategory(editingItem.category || (nextType === 'income' ? 'Salary' : 'Other'));
      setPaymentMethod(
        PAYMENT_METHODS.includes(editingItem.paymentMethod)
          ? editingItem.paymentMethod
          : PAYMENT_METHODS[0]
      );
      setNotes(editingItem.notes || '');
    } else {
      setType('expense');
      setDateStr(toLocalDateInput());
      setTitle('');
      setAmount('');
      setCategory(EXPENSE_CATEGORIES[0]);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setNotes('');
    }

    if (forceShowReceipt || editingItem?.hasReceipt) {
      setHideReceipt(false);
    } else {
      AsyncStorage.getItem(HIDE_RECEIPT_KEY)
        .then((val) => setHideReceipt(val === 'true'))
        .catch(() => setHideReceipt(false));
    }
  }, [visible, editingItem, forceShowReceipt]);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const existingReceiptMeta =
    editingItem?.hasReceipt && !removeExistingReceipt && !newReceipt
      ? editingItem.receiptMeta
      : null;

  const showReceiptControls = !hideReceipt || Boolean(newReceipt) || Boolean(existingReceiptMeta);

  function handleTypeSwitch(nextType) {
    setType(nextType);
    const nextCats = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
  }

  function handleToggleHide(val) {
    setHideReceipt(val);
    AsyncStorage.setItem(HIDE_RECEIPT_KEY, String(val)).catch(() => {});
  }

  async function handlePick(pickerFn) {
    setError('');
    setProcessingFile(true);
    try {
      const result = await pickerFn();
      if (result) {
        setNewReceipt(result);
        setRemoveExistingReceipt(false);
      }
    } catch (err) {
      setError(err.message || 'Could not attach receipt.');
    } finally {
      setProcessingFile(false);
    }
  }

  async function handleSave() {
    setError('');
    const trimmedTitle = title.trim();
    const numericAmount = Number(amount);

    if (!trimmedTitle) {
      setError('Please enter a title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter an amount greater than 0.');
      return;
    }

    const payload = {
      type,
      date: dateStr,
      title: trimmedTitle,
      amount: numericAmount,
      category,
      paymentMethod,
      notes: notes.trim(),
    };

    if (newReceipt) {
      payload.receipt = newReceipt;
    } else if (editingItem && removeExistingReceipt) {
      payload.removeReceipt = true;
    }

    await onSubmit(payload);
  }

  const parsedDate = new Date(`${dateStr}T00:00:00`);
  const safePickerDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {editingItem ? 'Edit Transaction' : 'Add Transaction'}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View
            style={[
              styles.typeToggle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => handleTypeSwitch('expense')}
              style={[
                styles.typeBtn,
                type === 'expense' && { backgroundColor: colors.expense },
              ]}
            >
              <Ionicons
                name="arrow-up-outline"
                size={16}
                color={type === 'expense' ? '#ffffff' : colors.textMuted}
              />
              <Text
                style={[
                  styles.typeBtnText,
                  { color: type === 'expense' ? '#ffffff' : colors.textMuted },
                ]}
              >
                Expense
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleTypeSwitch('income')}
              style={[
                styles.typeBtn,
                type === 'income' && { backgroundColor: colors.income },
              ]}
            >
              <Ionicons
                name="arrow-down-outline"
                size={16}
                color={type === 'income' ? '#ffffff' : colors.textMuted}
              />
              <Text
                style={[
                  styles.typeBtnText,
                  { color: type === 'income' ? '#ffffff' : colors.textMuted },
                ]}
              >
                Income
              </Text>
            </Pressable>
          </View>

          {Boolean(error) && (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          )}

          {/* Date placed above Title as requested */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Date</Text>
            <Pressable
              onPress={() => setShowDatePicker(true)}
              style={[
                styles.dateBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <Ionicons name="calendar-outline" size={18} color={colors.accent} />
              <Text style={[styles.dateText, { color: colors.text }]}>
                {formatDate(dateStr)}
              </Text>
            </Pressable>
            {showDatePicker && (
              <DateTimePicker
                value={safePickerDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(event, selectedDate) => {
                  if (Platform.OS !== 'ios') setShowDatePicker(false);
                  if (event.type !== 'dismissed' && selectedDate) {
                    setDateStr(toLocalDateInput(selectedDate));
                  }
                }}
              />
            )}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Title</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  color: colors.text,
                },
              ]}
              placeholder={
                type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Supermarket Groceries'
              }
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Amount (₹)</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  color: colors.text,
                },
              ]}
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Category</Text>
            <View style={styles.chipWrap}>
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.accent : colors.surface,
                        borderColor: active ? colors.accent : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#ffffff' : colors.text },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Payment Mode</Text>
            <View style={styles.paymentRow}>
              {PAYMENT_METHODS.map((mode) => {
                const active = paymentMethod === mode;
                return (
                  <Pressable
                    key={mode}
                    onPress={() => setPaymentMethod(mode)}
                    style={[
                      styles.paymentBtn,
                      {
                        backgroundColor: active ? colors.accent : colors.surface,
                        borderColor: active ? colors.accent : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#ffffff' : colors.text },
                      ]}
                    >
                      {mode}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Notes (optional)</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  color: colors.text,
                },
              ]}
              placeholder="Optional details..."
              placeholderTextColor={colors.textMuted}
              value={notes}
              onChangeText={setNotes}
              maxLength={300}
            />
          </View>

          {/* Receipt section with Hide toggle */}
          <View style={styles.field}>
            <View style={styles.receiptHeader}>
              <Text style={[styles.label, { color: colors.textMuted, marginBottom: 0 }]}>
                Receipt / Bill (Optional)
              </Text>
              <View style={styles.hideToggleRow}>
                <Text style={[styles.hideLabel, { color: colors.textMuted }]}>Hide</Text>
                <Switch
                  value={hideReceipt}
                  onValueChange={handleToggleHide}
                  trackColor={{ false: colors.borderStrong, true: colors.accent }}
                  thumbColor="#ffffff"
                />
              </View>
            </View>

            {showReceiptControls &&
              (newReceipt ? (
                <View
                  style={[
                    styles.receiptCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {newReceipt.mimeType.startsWith('image/') ? (
                    <Image
                      source={{ uri: newReceipt.dataUrl }}
                      style={styles.receiptThumb}
                    />
                  ) : (
                    <View
                      style={[styles.pdfThumb, { backgroundColor: colors.accentSoft }]}
                    >
                      <Ionicons name="document-text-outline" size={22} color={colors.accent} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.receiptName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {newReceipt.fileName}
                    </Text>
                    <Text style={[styles.receiptMeta, { color: colors.textMuted }]}>
                      {formatBytes(newReceipt.size)} • Ready to save
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setNewReceipt(null)}
                    style={[styles.trashBtn, { backgroundColor: colors.dangerSoft }]}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              ) : existingReceiptMeta ? (
                <View
                  style={[
                    styles.receiptCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.pdfThumb, { backgroundColor: colors.accentSoft }]}>
                    <Ionicons name="attach" size={22} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.receiptName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {existingReceiptMeta.fileName}
                    </Text>
                    <Text style={[styles.receiptMeta, { color: colors.textMuted }]}>
                      {formatBytes(existingReceiptMeta.size)} • Currently attached
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => onViewExistingReceipt(editingItem)}
                    style={[styles.trashBtn, { backgroundColor: colors.accentSoft }]}
                  >
                    <Ionicons name="eye-outline" size={16} color={colors.accent} />
                  </Pressable>
                  <Pressable
                    onPress={() => setRemoveExistingReceipt(true)}
                    style={[styles.trashBtn, { backgroundColor: colors.dangerSoft }]}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.pickerRow}>
                  <Pressable
                    onPress={() => handlePick(pickReceiptFromGallery)}
                    disabled={processingFile}
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Ionicons name="images-outline" size={18} color={colors.accent} />
                    <Text style={[styles.pickerText, { color: colors.accent }]}>
                      Gallery
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handlePick(pickReceiptFromCamera)}
                    disabled={processingFile}
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Ionicons name="camera-outline" size={18} color={colors.accent} />
                    <Text style={[styles.pickerText, { color: colors.accent }]}>
                      Camera
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handlePick(pickReceiptFromDocuments)}
                    disabled={processingFile}
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Ionicons name="document-outline" size={18} color={colors.accent} />
                    <Text style={[styles.pickerText, { color: colors.accent }]}>
                      PDF / File
                    </Text>
                  </Pressable>
                </View>
              ))}
            {processingFile && (
              <Text style={[styles.processingText, { color: colors.textMuted }]}>
                Preparing receipt...
              </Text>
            )}
          </View>

          <Pressable
            onPress={handleSave}
            disabled={saving || processingFile}
            style={[
              styles.saveBtn,
              {
                backgroundColor: type === 'income' ? colors.income : colors.accent,
                opacity: saving || processingFile ? 0.65 : 1,
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.saveText}>
                {editingItem
                  ? 'Update Transaction'
                  : type === 'income'
                    ? 'Add Income'
                    : 'Add Expense'}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  closeBtn: { padding: 4 },
  body: { padding: 16, paddingBottom: 40 },
  typeToggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    gap: 6,
    marginBottom: 14,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  typeBtnText: { fontSize: 14, fontWeight: '700' },
  errorBox: { borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { fontSize: 13, fontWeight: '600' },
  field: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dateText: { fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  paymentRow: { flexDirection: 'row', gap: 8 },
  paymentBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  receiptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  hideToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hideLabel: { fontSize: 12, fontWeight: '600' },
  pickerRow: { flexDirection: 'row', gap: 8 },
  pickerBtn: {
    flex: 1,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  pickerText: { fontSize: 12, fontWeight: '700' },
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  receiptThumb: { width: 44, height: 44, borderRadius: 8 },
  pdfThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptName: { fontSize: 13, fontWeight: '700' },
  receiptMeta: { fontSize: 11, marginTop: 2 },
  trashBtn: { padding: 8, borderRadius: 8 },
  processingText: { fontSize: 12, marginTop: 6 },
  saveBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  saveText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
});
