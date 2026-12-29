import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ALL_CATEGORIES } from '../constants/categories';
import { formatDate, getDatePresetRange, toLocalDateInput } from '../utils/format';

const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'this-month', label: 'This Month' },
  { id: 'last-30', label: 'Last 30 Days' },
  { id: 'this-year', label: 'This Year' },
];

const TYPE_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'expense', label: 'Expenses' },
  { id: 'income', label: 'Income' },
];

const SORT_OPTIONS = [
  { id: 'date-desc', label: 'Newest First' },
  { id: 'date-asc', label: 'Oldest First' },
  { id: 'amount-desc', label: 'Highest Amount' },
  { id: 'amount-asc', label: 'Lowest Amount' },
];

export default function FilterModal({
  visible,
  colors,
  filters,
  activePreset,
  onPresetChange,
  onFilterChange,
  onReset,
  onClose,
}) {
  const [pickingField, setPickingField] = useState(null);

  function getPickerValue(field) {
    const str = field === 'startDate' ? filters.startDate : filters.endDate;
    if (!str) return new Date();
    const d = new Date(`${str}T00:00:00`);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }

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
            Filters &amp; Date Range
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Transaction Type
          </Text>
          <View style={styles.chipWrap}>
            {TYPE_OPTIONS.map((opt) => {
              const active = filters.type === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => onFilterChange('type', opt.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: active ? colors.accent : colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#fff' : colors.text }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Quick Date Presets
          </Text>
          <View style={styles.chipWrap}>
            {DATE_PRESETS.map((preset) => {
              const active = activePreset === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    const range = getDatePresetRange(preset.id);
                    onPresetChange(preset.id, range);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: active ? colors.accent : colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#fff' : colors.text }]}>
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Custom Date Range
          </Text>
          <View style={styles.dateRow}>
            <Pressable
              onPress={() => setPickingField('startDate')}
              style={[
                styles.dateBox,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.dateLabel, { color: colors.textMuted }]}>From Date</Text>
              <Text style={[styles.dateValue, { color: colors.text }]}>
                {filters.startDate ? formatDate(filters.startDate) : 'Any'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPickingField('endDate')}
              style={[
                styles.dateBox,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.dateLabel, { color: colors.textMuted }]}>To Date</Text>
              <Text style={[styles.dateValue, { color: colors.text }]}>
                {filters.endDate ? formatDate(filters.endDate) : 'Any'}
              </Text>
            </Pressable>
          </View>

          {pickingField && (
            <DateTimePicker
              value={getPickerValue(pickingField)}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={(event, selectedDate) => {
                const field = pickingField;
                if (Platform.OS !== 'ios') setPickingField(null);
                if (event.type !== 'dismissed' && selectedDate) {
                  onFilterChange(field, toLocalDateInput(selectedDate));
                }
              }}
            />
          )}

          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Category</Text>
          <View style={styles.chipWrap}>
            {['All', ...ALL_CATEGORIES].map((cat) => {
              const active = filters.category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => onFilterChange('category', cat)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: active ? colors.accent : colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#fff' : colors.text }]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Sort By</Text>
          <View style={styles.chipWrap}>
            {SORT_OPTIONS.map((opt) => {
              const active = filters.sort === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => onFilterChange('sort', opt.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: active ? colors.accent : colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#fff' : colors.text }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.footerBtns}>
            <Pressable
              onPress={onReset}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: colors.text }]}>Reset All</Text>
            </Pressable>
            <Pressable
              onPress={onClose}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.accent, borderColor: colors.accent },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>Apply</Text>
            </Pressable>
          </View>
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
  sectionTitle: { fontSize: 12, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateBox: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 12 },
  dateLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  dateValue: { fontSize: 14, fontWeight: '700' },
  footerBtns: { flexDirection: 'row', gap: 10, marginTop: 24 },
  actionBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  actionBtnText: { fontSize: 15, fontWeight: '700' },
});
