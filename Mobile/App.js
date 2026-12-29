import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { fetchCurrentUser, logoutUser } from './src/api/auth';
import { getStoredToken } from './src/api/client';
import {
  createExpense,
  deleteExpense,
  fetchExpenseReceipt,
  fetchExpenses,
  updateExpense,
} from './src/api/expenses';
import AuthScreen from './src/components/AuthScreen';
import FilterModal from './src/components/FilterModal';
import ReceiptViewerModal from './src/components/ReceiptViewerModal';
import SummarySection from './src/components/SummarySection';
import TransactionFormModal from './src/components/TransactionFormModal';
import { CATEGORY_STYLES } from './src/constants/categories';
import { THEMES } from './src/constants/theme';
import { describeDateRange, formatCurrency, formatDate } from './src/utils/format';
import { exportMobilePdfReport } from './src/utils/reports';

const THEME_KEY = 'mobile_expense_theme';

const DEFAULT_FILTERS = {
  type: 'all',
  category: 'All',
  startDate: '',
  endDate: '',
  search: '',
  sort: 'date-desc',
};

function MainApp() {
  const [themeMode, setThemeMode] = useState('light');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authMessage, setAuthMessage] = useState('');

  const [transactions, setTransactions] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [activePreset, setActivePreset] = useState('all');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Modals
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [forceShowReceipt, setForceShowReceipt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Receipt viewer
  const [receiptTarget, setReceiptTarget] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  const colors = THEMES[themeMode] || THEMES.light;

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((val) => {
        if (val === 'dark' || val === 'light') setThemeMode(val);
      })
      .catch(() => {});
  }, []);

  const handleLogout = useCallback(async (message = '') => {
    await logoutUser();
    setUser(null);
    setTransactions([]);
    setFilters(DEFAULT_FILTERS);
    setActivePreset('all');
    setError('');
    setAuthMessage(message);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = await getStoredToken();
      if (!token) {
        if (active) setAuthChecking(false);
        return;
      }
      try {
        const verified = await fetchCurrentUser();
        if (active) setUser(verified);
      } catch {
        if (active) await handleLogout('Session expired. Please log in again.');
      } finally {
        if (active) setAuthChecking(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [handleLogout]);

  const loadTransactions = useCallback(
    async (activeFilters, isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const data = await fetchExpenses(activeFilters);
        setTransactions(data);
      } catch (err) {
        if (err.response?.status === 401) {
          await handleLogout('Session expired. Please log in again.');
          return;
        }
        setError(err.response?.data?.message || 'Failed to load transactions.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, handleLogout]
  );

  useEffect(() => {
    if (!user) return undefined;
    const timer = setTimeout(() => {
      loadTransactions(filters);
    }, 200);
    return () => clearTimeout(timer);
  }, [user, filters, loadTransactions]);

  function toggleTheme() {
    const next = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(next);
    AsyncStorage.setItem(THEME_KEY, next).catch(() => {});
  }

  function openNewForm() {
    setEditingItem(null);
    setForceShowReceipt(false);
    setFormVisible(true);
  }

  function openEditForm(item, openReceipt = false) {
    setEditingItem(item);
    setForceShowReceipt(openReceipt);
    setFormVisible(true);
  }

  async function handleSaveTransaction(payload) {
    setSaving(true);
    try {
      if (editingItem) {
        await updateExpense(editingItem._id, payload);
      } else {
        await createExpense(payload);
      }
      setFormVisible(false);
      setEditingItem(null);
      setForceShowReceipt(false);
      await loadTransactions(filters);
    } catch (err) {
      if (err.response?.status === 401) {
        setFormVisible(false);
        await handleLogout('Session expired. Please log in again.');
        return;
      }
      Alert.alert('Save Error', err.response?.data?.message || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item) {
    Alert.alert(
      'Delete Transaction',
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteExpense(item._id);
              await loadTransactions(filters);
            } catch (err) {
              Alert.alert('Delete Failed', err.response?.data?.message || 'Could not delete.');
            }
          },
        },
      ]
    );
  }

  async function handleViewReceipt(item) {
    setReceiptTarget(item);
    setReceiptData(null);
    setReceiptError('');
    setReceiptLoading(true);
    try {
      const data = await fetchExpenseReceipt(item._id);
      setReceiptData(data);
    } catch (err) {
      setReceiptError(err.response?.data?.message || 'Failed to load receipt.');
    } finally {
      setReceiptLoading(false);
    }
  }

  async function handleExportPdf() {
    if (transactions.length === 0) return;
    setExportingPdf(true);
    try {
      await exportMobilePdfReport({ transactions, filters, user });
    } catch (err) {
      Alert.alert('Export Error', err.message || 'Could not export PDF report.');
    } finally {
      setExportingPdf(false);
    }
  }

  if (authChecking) {
    return (
      <SafeAreaView style={[styles.centerSafe, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Checking session...
        </Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar style={colors.mode === 'dark' ? 'light' : 'dark'} />
        <AuthScreen
          colors={colors}
          onToggleTheme={toggleTheme}
          initialMessage={authMessage}
          onAuthenticated={(loggedInUser) => {
            setAuthMessage('');
            setUser(loggedInUser);
          }}
        />
      </>
    );
  }

  const activeFilterBadge =
    filters.type !== 'all' ||
    filters.category !== 'All' ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate) ||
    filters.sort !== 'date-desc';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <StatusBar style={colors.mode === 'dark' ? 'light' : 'dark'} />

      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.brandRow}>
          <View style={[styles.brandBadge, { backgroundColor: colors.accent }]}>
            <Ionicons name="wallet-outline" size={20} color="#ffffff" />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Income &amp; Expense
            </Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
              {user.name}
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleTheme}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name={colors.mode === 'light' ? 'moon-outline' : 'sunny-outline'}
              size={18}
              color={colors.text}
            />
          </Pressable>
          <Pressable
            onPress={() => handleLogout('')}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadTransactions(filters, true)}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <View>
            {Boolean(error) && (
              <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
                <Text style={{ color: colors.danger, fontWeight: '600' }}>{error}</Text>
              </View>
            )}

            <SummarySection
              transactions={transactions}
              filters={filters}
              colors={colors}
            />

            {/* Search + Filter + PDF Export Toolbar */}
            <View style={styles.toolbar}>
              <View
                style={[
                  styles.searchWrap,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}
              >
                <Ionicons name="search-outline" size={16} color={colors.textMuted} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Search title or notes..."
                  placeholderTextColor={colors.textMuted}
                  value={filters.search}
                  onChangeText={(text) => setFilters((prev) => ({ ...prev, search: text }))}
                />
              </View>

              <Pressable
                onPress={() => setFilterVisible(true)}
                style={[
                  styles.toolBtn,
                  {
                    backgroundColor: activeFilterBadge ? colors.accent : colors.surface,
                    borderColor: activeFilterBadge ? colors.accent : colors.borderStrong,
                  },
                ]}
              >
                <Ionicons
                  name="options-outline"
                  size={17}
                  color={activeFilterBadge ? '#ffffff' : colors.text}
                />
              </Pressable>

              <Pressable
                onPress={handleExportPdf}
                disabled={transactions.length === 0 || exportingPdf}
                style={[
                  styles.toolBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    opacity: transactions.length === 0 ? 0.5 : 1,
                  },
                ]}
              >
                <Ionicons name="document-text-outline" size={17} color={colors.accent} />
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Transactions ({transactions.length})
              </Text>
              <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
                {describeDateRange(filters.startDate, filters.endDate)}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyWrap}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Loading transactions...
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyRupee, { color: colors.textMuted }]}>₹</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No matching transactions
              </Text>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Tap + Add below to record income or expenses.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const isIncome = item.type === 'income';
          const catStyle = CATEGORY_STYLES[item.category] || CATEGORY_STYLES.Other;

          return (
            <View
              style={[
                styles.itemCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.itemTop}>
                <View
                  style={[
                    styles.itemAvatar,
                    {
                      backgroundColor: isIncome ? colors.incomeSoft : colors.expenseSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={isIncome ? 'arrow-down-outline' : 'arrow-up-outline'}
                    size={17}
                    color={isIncome ? colors.income : colors.expense}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View style={styles.badgeRow}>
                    <View style={[styles.catBadge, { backgroundColor: catStyle.bg }]}>
                      <Text style={[styles.catBadgeText, { color: catStyle.color }]}>
                        {item.category}
                      </Text>
                    </View>
                    {Boolean(item.paymentMethod) && (
                      <View
                        style={[
                          styles.payBadge,
                          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                        ]}
                      >
                        <Text style={[styles.payBadgeText, { color: colors.text }]}>
                          {item.paymentMethod}
                        </Text>
                      </View>
                    )}
                    <Text style={[styles.itemDate, { color: colors.textMuted }]}>
                      {formatDate(item.date)}
                    </Text>
                  </View>
                  {Boolean(item.notes) && (
                    <Text style={[styles.itemNotes, { color: colors.textMuted }]} numberOfLines={1}>
                      {item.notes}
                    </Text>
                  )}
                </View>

                <Text
                  style={[
                    styles.itemAmount,
                    { color: isIncome ? colors.income : colors.expense },
                  ]}
                >
                  {isIncome ? '+' : '-'}
                  {formatCurrency(item.amount)}
                </Text>
              </View>

              <View style={[styles.itemActions, { borderTopColor: colors.border }]}>
                {item.hasReceipt ? (
                  <Pressable
                    onPress={() => handleViewReceipt(item)}
                    style={[styles.miniBtn, { backgroundColor: colors.accentSoft }]}
                  >
                    <Ionicons name="attach" size={14} color={colors.accent} />
                    <Text style={[styles.miniBtnText, { color: colors.accent }]}>
                      View Receipt
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => openEditForm(item, true)}
                    style={[styles.miniBtn, { backgroundColor: colors.surfaceSubtle }]}
                  >
                    <Ionicons name="attach" size={14} color={colors.textMuted} />
                    <Text style={[styles.miniBtnText, { color: colors.textMuted }]}>
                      + Receipt
                    </Text>
                  </Pressable>
                )}

                <View style={{ flex: 1 }} />

                <Pressable
                  onPress={() => openEditForm(item, false)}
                  style={[styles.miniBtn, { backgroundColor: colors.surfaceSubtle }]}
                >
                  <Ionicons name="create-outline" size={14} color={colors.text} />
                  <Text style={[styles.miniBtnText, { color: colors.text }]}>Edit</Text>
                </Pressable>

                <Pressable
                  onPress={() => confirmDelete(item)}
                  style={[styles.miniBtn, { backgroundColor: colors.dangerSoft }]}
                >
                  <Ionicons name="trash-outline" size={14} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      {/* Floating Add Button */}
      <Pressable
        onPress={openNewForm}
        style={[styles.fab, { backgroundColor: colors.accent }]}
      >
        <Ionicons name="add" size={24} color="#ffffff" />
        <Text style={styles.fabText}>Add</Text>
      </Pressable>

      <TransactionFormModal
        visible={formVisible}
        colors={colors}
        editingItem={editingItem}
        forceShowReceipt={forceShowReceipt}
        saving={saving}
        onClose={() => {
          setFormVisible(false);
          setEditingItem(null);
          setForceShowReceipt(false);
        }}
        onSubmit={handleSaveTransaction}
        onViewExistingReceipt={handleViewReceipt}
      />

      <FilterModal
        visible={filterVisible}
        colors={colors}
        filters={filters}
        activePreset={activePreset}
        onPresetChange={(presetId, range) => {
          setActivePreset(presetId);
          setFilters((prev) => ({
            ...prev,
            startDate: range.startDate,
            endDate: range.endDate,
          }));
        }}
        onFilterChange={(key, value) => {
          if (key === 'startDate' || key === 'endDate') setActivePreset('custom');
          setFilters((prev) => ({ ...prev, [key]: value }));
        }}
        onReset={() => {
          setActivePreset('all');
          setFilters(DEFAULT_FILTERS);
        }}
        onClose={() => setFilterVisible(false)}
      />

      <ReceiptViewerModal
        expense={receiptTarget}
        receipt={receiptData}
        loading={receiptLoading}
        error={receiptError}
        colors={colors}
        onClose={() => {
          setReceiptTarget(null);
          setReceiptData(null);
          setReceiptError('');
        }}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centerSafe: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 10, fontSize: 13 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSub: { fontSize: 12 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  listContent: { padding: 14, paddingBottom: 90 },
  errorBox: { borderRadius: 10, padding: 10, marginBottom: 10 },
  toolbar: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 14 },
  toolBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  sectionSub: { fontSize: 12 },
  emptyWrap: { alignItems: 'center', paddingVertical: 30, gap: 8 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyRupee: { fontSize: 28, fontWeight: '800' },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptyText: { fontSize: 13, textAlign: 'center' },
  itemCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemAvatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 15, fontWeight: '700' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  catBadge: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
  payBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  payBadgeText: { fontSize: 11, fontWeight: '600' },
  itemDate: { fontSize: 11 },
  itemNotes: { fontSize: 12, marginTop: 4 },
  itemAmount: { fontSize: 15, fontWeight: '800' },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
  },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  miniBtnText: { fontSize: 12, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 99,
    paddingHorizontal: 18,
    paddingVertical: 13,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  fabText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
