import { Text, View, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useState, useMemo, useCallback } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";
import {
  DISPATCH_STATUS_COLORS,
  DISPATCH_STATUS_LABELS,
  Dispatch,
} from "@/types";

export default function CalendarScreen() {
  const router = useRouter();
  const colors = useColors();
  const { dispatches, getDriverById, getCustomerById, getDispatchesByDate } = useData();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  // Get current month dates
  const monthDates = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const dates: Date[] = [];
    
    // Add padding for days before first day of month
    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      dates.push(date);
    }
    
    // Add all days of the month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      dates.push(new Date(year, month, i));
    }
    
    // Add padding for days after last day of month
    const endPadding = 6 - lastDay.getDay();
    for (let i = 1; i <= endPadding; i++) {
      dates.push(new Date(year, month + 1, i));
    }
    
    return dates;
  }, [selectedDate]);

  // Get dispatches for selected date
  const selectedDateDispatches = useMemo(() => {
    const dateStr = selectedDate.toISOString().split('T')[0];
    return getDispatchesByDate(dateStr).sort(
      (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
    );
  }, [selectedDate, getDispatchesByDate]);

  // Check if date has dispatches
  const getDispatchCountForDate = useCallback((date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return dispatches.filter(d => d.datetime.startsWith(dateStr)).length;
  }, [dispatches]);

  const formatTime = (datetime: string) => {
    const date = new Date(datetime);
    return date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelectedDate = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === selectedDate.getMonth();
  };

  const goToPreviousMonth = () => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  const renderDispatchItem = ({ item }: { item: Dispatch }) => {
    const driver = getDriverById(item.driverId);
    const customer = getCustomerById(item.customerId);
    
    return (
      <TouchableOpacity
        onPress={() => router.push(`/dispatch/${item.id}` as any)}
        className="bg-surface rounded-xl p-4 border border-border mb-3"
        style={styles.dispatchCard}
      >
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="text-foreground font-semibold">
                {formatTime(item.datetime)}
              </Text>
              <View
                className="px-2 py-1 rounded"
                style={{ backgroundColor: DISPATCH_STATUS_COLORS[item.status] + '20' }}
              >
                <Text
                  className="text-xs font-medium"
                  style={{ color: DISPATCH_STATUS_COLORS[item.status] }}
                >
                  {DISPATCH_STATUS_LABELS[item.status]}
                </Text>
              </View>
            </View>
            <Text className="text-foreground mt-2">{customer?.name || '顧客未設定'}</Text>
            <View className="mt-2">
              <View className="flex-row items-center">
                <IconSymbol name="location.fill" size={14} color={colors.success} />
                <Text className="text-sm text-muted ml-1 flex-1" numberOfLines={1}>
                  {item.pickup.address}
                </Text>
              </View>
              <View className="flex-row items-center mt-1">
                <IconSymbol name="location.fill" size={14} color={colors.error} />
                <Text className="text-sm text-muted ml-1 flex-1" numberOfLines={1}>
                  {item.dropoff.address}
                </Text>
              </View>
            </View>
          </View>
          <View className="items-end">
            <IconSymbol name="car.fill" size={16} color={colors.muted} />
            <Text className="text-xs text-muted mt-1">{driver?.name || '未割当'}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const weekDays = ['日', '月', '火', '水', '木', '金', '土'];

  return (
    <ScreenContainer className="px-4 pt-2">
      <View className="flex-1">
        {/* Header */}
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-2xl font-bold text-foreground">カレンダー</Text>
          <TouchableOpacity
            onPress={() => router.push('/dispatch/new' as any)}
            className="bg-primary rounded-full p-3"
            style={styles.addButton}
          >
            <IconSymbol name="plus.circle.fill" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Month Navigation */}
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity onPress={goToPreviousMonth} className="p-2">
            <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <TouchableOpacity onPress={goToToday}>
            <Text className="text-lg font-semibold text-foreground">
              {selectedDate.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' })}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={goToNextMonth} className="p-2">
            <IconSymbol name="arrow.right" size={24} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        {/* Week Days Header */}
        <View className="flex-row mb-2">
          {weekDays.map((day, index) => (
            <View key={day} className="flex-1 items-center py-2">
              <Text
                className={`text-sm font-medium ${
                  index === 0 ? 'text-error' : index === 6 ? 'text-primary' : 'text-muted'
                }`}
              >
                {day}
              </Text>
            </View>
          ))}
        </View>

        {/* Calendar Grid */}
        <View className="flex-row flex-wrap mb-4">
          {monthDates.map((date, index) => {
            const dispatchCount = getDispatchCountForDate(date);
            const today = isToday(date);
            const selected = isSelectedDate(date);
            const currentMonth = isCurrentMonth(date);
            
            return (
              <TouchableOpacity
                key={index}
                onPress={() => setSelectedDate(date)}
                className="items-center justify-center py-2"
                style={{ width: '14.28%' }}
              >
                <View
                  className={`w-10 h-10 items-center justify-center rounded-full ${
                    selected ? 'bg-primary' : today ? 'bg-primary/20' : ''
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      selected
                        ? 'text-background font-bold'
                        : today
                        ? 'text-primary font-bold'
                        : currentMonth
                        ? 'text-foreground'
                        : 'text-muted/50'
                    }`}
                  >
                    {date.getDate()}
                  </Text>
                </View>
                {dispatchCount > 0 && (
                  <View className="flex-row gap-0.5 mt-1">
                    {Array.from({ length: Math.min(dispatchCount, 3) }).map((_, i) => (
                      <View
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-primary"
                      />
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected Date Dispatches */}
        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-foreground">
              {selectedDate.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })}の配車
            </Text>
            <Text className="text-sm text-muted">{selectedDateDispatches.length}件</Text>
          </View>

          {selectedDateDispatches.length === 0 ? (
            <View className="flex-1 items-center justify-center">
              <IconSymbol name="calendar" size={48} color={colors.muted} />
              <Text className="text-muted mt-2">この日の配車予定はありません</Text>
              <TouchableOpacity
                onPress={() => router.push('/dispatch/new' as any)}
                className="mt-3 bg-primary px-4 py-2 rounded-lg"
              >
                <Text className="text-background font-medium">新規配車を作成</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={selectedDateDispatches}
              renderItem={renderDispatchItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  addButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dispatchCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
});
