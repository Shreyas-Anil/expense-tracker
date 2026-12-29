import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { CATEGORY_STYLES } from '../constants/categories';
import { describeDateRange, formatCurrency } from '../utils/format';

export default function SummarySection({ transactions, filters, colors }) {
  let totalIncome = 0;
  let totalExpenses = 0;
  let receiptCount = 0;
  const expenseByCategory = {};

  for (const item of transactions) {
    const amt = Number(item.amount || 0);
    const cat = item.category || 'Other';
    if (item.hasReceipt) receiptCount += 1;

    if (item.type === 'income') {
      totalIncome += amt;
    } else {
      totalExpenses += amt;
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
    }
  }

  const netBalance = totalIncome - totalExpenses;
  const dateLabel = describeDateRange(filters.startDate, filters.endDate);
  const sortedExpenseCats = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]);

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.accent },
          ]}
        >
          <View style={styles.cardTop}>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Net Balance</Text>
            <View style={[styles.iconPill, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="scale-outline" size={15} color={colors.accent} />
            </View>
          </View>
          <Text
            style={[
              styles.cardValue,
              { color: netBalance >= 0 ? colors.income : colors.expense },
            ]}
          >
            {netBalance >= 0 ? '+' : ''}
            {formatCurrency(netBalance)}
          </Text>
          <Text style={[styles.cardHint, { color: colors.textMuted }]} numberOfLines={1}>
            {dateLabel}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardTop}>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Total Income</Text>
            <View style={[styles.iconPill, { backgroundColor: colors.incomeSoft }]}>
              <Ionicons name="arrow-down-outline" size={15} color={colors.income} />
            </View>
          </View>
          <Text style={[styles.cardValue, { color: colors.income }]}>
            +{formatCurrency(totalIncome)}
          </Text>
          <Text style={[styles.cardHint, { color: colors.textMuted }]}>
            In selected range
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardTop}>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Total Expenses</Text>
            <View style={[styles.iconPill, { backgroundColor: colors.expenseSoft }]}>
              <Ionicons name="arrow-up-outline" size={15} color={colors.expense} />
            </View>
          </View>
          <Text style={[styles.cardValue, { color: colors.expense }]}>
            -{formatCurrency(totalExpenses)}
          </Text>
          <Text style={[styles.cardHint, { color: colors.textMuted }]} numberOfLines={1}>
            {sortedExpenseCats[0] ? `Top: ${sortedExpenseCats[0][0]}` : 'No expenses'}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardTop}>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Transactions</Text>
            <View style={[styles.iconPill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.rupeeGlyph, { color: colors.accent }]}>₹</Text>
            </View>
          </View>
          <Text style={[styles.cardValue, { color: colors.text }]}>
            {transactions.length}
          </Text>
          <Text style={[styles.cardHint, { color: colors.textMuted }]}>
            {receiptCount} receipt{receiptCount === 1 ? '' : 's'} attached
          </Text>
        </View>
      </View>

      {sortedExpenseCats.length > 0 && (
        <View
          style={[
            styles.breakdownCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.breakdownTitle, { color: colors.text }]}>
            Expense Breakdown
          </Text>
          {sortedExpenseCats.slice(0, 5).map(([cat, amt]) => {
            const pct = totalExpenses > 0 ? Math.round((amt / totalExpenses) * 100) : 0;
            const catStyle = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other;
            return (
              <View key={cat} style={styles.barRow}>
                <View style={styles.barMeta}>
                  <Text style={[styles.barLabel, { color: colors.text }]}>{cat}</Text>
                  <Text style={[styles.barAmount, { color: colors.textMuted }]}>
                    {formatCurrency(amt)} ({pct}%)
                  </Text>
                </View>
                <View
                  style={[
                    styles.track,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.max(pct, 3)}%`,
                        backgroundColor: catStyle.color,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    width: '48.5%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontSize: 12, fontWeight: '600' },
  iconPill: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rupeeGlyph: { fontSize: 14, fontWeight: '800' },
  cardValue: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  cardHint: { fontSize: 11, marginTop: 2 },
  breakdownCard: { borderWidth: 1, borderRadius: 14, padding: 12 },
  breakdownTitle: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
  barRow: { marginBottom: 8 },
  barMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { fontSize: 12, fontWeight: '600' },
  barAmount: { fontSize: 12 },
  track: { height: 7, borderRadius: 99, borderWidth: 1, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99 },
});
