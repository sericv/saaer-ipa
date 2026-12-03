import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowUpDown, CheckCircle2, Plus, Search, X } from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useSair } from '../../src/contexts/SairContext';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { TaskRow } from '../../src/components/TaskRow';
import { EmptyState } from '../../src/components/EmptyState';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import {
  isParentTask,
  isSubtask,
  isTaskCompleted,
  normalizeTaskStatus,
} from '../../src/utils/taskHierarchy';
import { isOverdueDate, isTodayDate } from '../../src/utils/dateUtils';
import { Task } from '../../src/types/models';

type HierarchyFilter = 'all' | 'parents' | 'subtasks';
type StatusFilter = 'all' | 'pending' | 'in_progress' | 'completed';
type QuickFilter = 'all' | 'today' | 'overdue' | 'high';
type SortMode = 'closest' | 'newest' | 'priority';

const PRIORITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

export default function TasksScreen() {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t } = useLanguage();
  const { tasks, toggleTaskComplete, triggerHaptic } = useSair();

  const [hierarchyFilter, setHierarchyFilter] = useState<HierarchyFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('closest');
  const [search, setSearch] = useState('');

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = tasks.filter((task) => {
      if (hierarchyFilter === 'all' && isSubtask(task)) return false;
      if (hierarchyFilter === 'parents' && !isParentTask(task)) return false;
      if (hierarchyFilter === 'subtasks' && !isSubtask(task)) return false;

      const normStatus = normalizeTaskStatus(task);
      if (statusFilter !== 'all' && normStatus !== statusFilter) return false;

      if (quickFilter === 'today' && !isTodayDate(task.dueDate)) return false;
      if (
        quickFilter === 'overdue' &&
        (isTaskCompleted(task) || !isOverdueDate(task.dueDate))
      ) {
        return false;
      }
      if (quickFilter === 'high' && task.priority !== 'high') return false;

      if (query) {
        const hay = `${task.title} ${task.description || ''} ${task.category || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aDone = isTaskCompleted(a);
      const bDone = isTaskCompleted(b);
      if (aDone !== bDone) return aDone ? 1 : -1;

      if (sortMode === 'priority') {
        const diff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
        if (diff !== 0) return diff;
      } else if (sortMode === 'closest') {
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [tasks, hierarchyFilter, statusFilter, quickFilter, sortMode, search]);

  const cycleSort = () => {
    triggerHaptic('light');
    setSortMode((prev) =>
      prev === 'closest' ? 'newest' : prev === 'newest' ? 'priority' : 'closest'
    );
  };

  const renderItem = ({ item }: { item: Task }) => (
    <TaskRow
      task={item}
      allTasks={tasks}
      onPress={() => router.push({ pathname: '/task/[id]', params: { id: item.id } })}
      onToggleComplete={() => toggleTaskComplete(item.id)}
    />
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <ScreenHeader
        title={t('tasks.title')}
        rightSlot={
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              router.push('/task-form');
            }}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: pressed ? colors.accentPressed : colors.accent },
            ]}
            accessibilityLabel={t('tasks.newTask')}
          >
            <Plus size={19} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        }
      />

      {/* Search + Segmented Controls */}
      <View style={styles.controlsWrap}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.canvasElevated,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <Search size={16} color={colors.textTertiary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('tasks.searchPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.textPrimary, textAlign }]}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={15} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>

        {/* Hierarchy Segmented */}
        <View
          style={[
            styles.segmented,
            {
              backgroundColor: colors.canvasSubtle,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          {(['all', 'parents', 'subtasks'] as HierarchyFilter[]).map((key) => {
            const active = hierarchyFilter === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  triggerHaptic('light');
                  setHierarchyFilter(key);
                }}
                style={[
                  styles.segmentItem,
                  active && {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active ? colors.textPrimary : colors.textSecondary,
                      fontFamily: active ? FONTS.semibold : FONTS.medium,
                    },
                  ]}
                >
                  {t(`tasks.views.${key}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Status & Quick Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.chipsRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {(['all', 'pending', 'in_progress', 'completed'] as StatusFilter[]).map((st) => {
            const active = statusFilter === st;
            return (
              <Pressable
                key={st}
                onPress={() => {
                  triggerHaptic('light');
                  setStatusFilter(st);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.accent : colors.canvasElevated,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {t(`tasks.statuses.${st}`)}
                </Text>
              </Pressable>
            );
          })}

          <View style={[styles.divider, { backgroundColor: colors.borderStrong }]} />

          {(['today', 'overdue', 'high'] as QuickFilter[]).map((qf) => {
            const active = quickFilter === qf;
            return (
              <Pressable
                key={qf}
                onPress={() => {
                  triggerHaptic('light');
                  setQuickFilter((prev) => (prev === qf ? 'all' : qf));
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.accentSoft : colors.canvasElevated,
                    borderColor: active ? colors.accentBorder : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.accent : colors.textSecondary },
                  ]}
                >
                  {t(`tasks.filters.${qf}`)}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={cycleSort}
            style={[
              styles.chip,
              {
                backgroundColor: colors.canvasElevated,
                borderColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <ArrowUpDown size={12} color={colors.accent} />
            <Text style={[styles.chipText, { color: colors.textPrimary }]}>
              {t(`tasks.sort.${sortMode}`)}
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon={<CheckCircle2 size={26} color={colors.accent} strokeWidth={1.8} />}
            title={t('tasks.emptyTitle')}
            description={t('tasks.emptyDesc')}
            primaryAction={{
              label: t('tasks.emptyAction'),
              icon: <Plus size={16} color="#FFFFFF" />,
              onPress: () => router.push('/task-form'),
            }}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsWrap: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  searchBox: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    height: '100%',
  },
  segmented: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentItem: {
    flex: 1,
    borderRadius: RADII.sm,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 13,
  },
  chipsRow: {
    gap: 6,
    alignItems: 'center',
    paddingVertical: 2,
  },
  chip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 5,
  },
  chipText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  divider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: 110,
    gap: SPACING.sm,
  },
});
