import { ScrollView, Text, View, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useMemo } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";
import {
  DRIVER_STATUS_COLORS,
  DISPATCH_STATUS_COLORS,
  DISPATCH_STATUS_LABELS,
} from "@/types";

export default function DashboardScreen() {
  const router = useRouter();
  const colors = useColors();
  const { drivers, dispatches, getTodayDispatches, getDriverById, getCustomerById } = useData();

  const todayDispatches = useMemo(() => getTodayDispatches(), [getTodayDispatches]);

  const stats = useMemo(() => {
    const activeDrivers = drivers.filter((d) => d.status === 'available' || d.status === 'dispatched').length;
    const completedToday = todayDispatches.filter((d) => d.status === 'completed').length;
    const inProgressToday = todayDispatches.filter((d) => d.status === 'in_progress').length;
    return {
      totalToday: todayDispatches.length,
      completedToday,
      inProgressToday,
      activeDrivers,
    };
  }, [drivers, todayDispatches]);

  const recentDispatches = useMemo(() => {
    return [...dispatches]
      .sort((a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime())
      .slice(0, 3);
  }, [dispatches]);

  const formatTime = (datetime: string) => {
    const date = new Date(datetime);
    return date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (datetime: string) => {
    const date = new Date(datetime);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return '今日';
    }
    return date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' });
  };

  return (
    <ScreenContainer className="px-4 pt-2">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="gap-6 pb-6">
          {/* Header */}
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-2xl font-bold text-foreground">ダッシュボード</Text>
              <Text className="text-sm text-muted mt-1">
                {new Date().toLocaleDateString('ja-JP', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric',
                  weekday: 'long'
                })}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/dispatch/new' as any)}
              className="bg-primary rounded-full p-3"
              style={styles.addButton}
            >
              <IconSymbol name="plus.circle.fill" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Stats Cards */}
          <View className="flex-row gap-3">
            <View className="flex-1 bg-surface rounded-xl p-4 border border-border">
              <Text className="text-muted text-sm">本日の配車</Text>
              <Text className="text-3xl font-bold text-foreground mt-1">{stats.totalToday}</Text>
              <Text className="text-xs text-muted mt-1">
                完了: {stats.completedToday} / 進行中: {stats.inProgressToday}
              </Text>
            </View>
            <View className="flex-1 bg-surface rounded-xl p-4 border border-border">
              <Text className="text-muted text-sm">稼働中ドライバー</Text>
              <Text className="text-3xl font-bold text-foreground mt-1">{stats.activeDrivers}</Text>
              <Text className="text-xs text-muted mt-1">
                全{drivers.length}名中
              </Text>
            </View>
          </View>

          {/* Driver Status Overview */}
          <View className="bg-surface rounded-xl p-4 border border-border">
            <Text className="text-lg font-semibold text-foreground mb-3">ドライバー状況</Text>
            <View className="flex-row flex-wrap gap-2">
              {(['available', 'dispatched', 'break', 'off'] as const).map((status) => {
                const count = drivers.filter((d) => d.status === status).length;
                const labels = { available: '空き', dispatched: '配車中', break: '休憩', off: 'オフ' };
                return (
                  <View
                    key={status}
                    className="flex-row items-center px-3 py-2 rounded-lg"
                    style={{ backgroundColor: DRIVER_STATUS_COLORS[status] + '20' }}
                  >
                    <View
                      className="w-2 h-2 rounded-full mr-2"
                      style={{ backgroundColor: DRIVER_STATUS_COLORS[status] }}
                    />
                    <Text className="text-sm text-foreground">{labels[status]}: {count}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Recent Dispatches */}
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-semibold text-foreground">直近の配車</Text>
              <TouchableOpacity onPress={() => router.push('/calendar')}>
                <Text className="text-primary text-sm">すべて見る</Text>
              </TouchableOpacity>
            </View>

            {recentDispatches.length === 0 ? (
              <View className="bg-surface rounded-xl p-6 border border-border items-center">
                <IconSymbol name="car.fill" size={40} color={colors.muted} />
                <Text className="text-muted mt-2">配車予定がありません</Text>
                <TouchableOpacity
                  onPress={() => router.push('/dispatch/new' as any)}
                  className="mt-3 bg-primary px-4 py-2 rounded-lg"
                >
                  <Text className="text-background font-medium">新規配車を作成</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="gap-3">
                {recentDispatches.map((dispatch) => {
                  const driver = getDriverById(dispatch.driverId);
                  const customer = getCustomerById(dispatch.customerId);
                  return (
                    <TouchableOpacity
                      key={dispatch.id}
                      onPress={() => router.push(`/dispatch/${dispatch.id}` as any)}
                      className="bg-surface rounded-xl p-4 border border-border"
                      style={styles.dispatchCard}
                    >
                      <View className="flex-row items-start justify-between">
                        <View className="flex-1">
                          <View className="flex-row items-center gap-2">
                            <View
                              className="px-2 py-1 rounded"
                              style={{ backgroundColor: DISPATCH_STATUS_COLORS[dispatch.status] + '20' }}
                            >
                              <Text
                                className="text-xs font-medium"
                                style={{ color: DISPATCH_STATUS_COLORS[dispatch.status] }}
                              >
                                {DISPATCH_STATUS_LABELS[dispatch.status]}
                              </Text>
                            </View>
                            <Text className="text-sm text-muted">
                              {formatDate(dispatch.datetime)} {formatTime(dispatch.datetime)}
                            </Text>
                          </View>
                          <Text className="text-foreground font-medium mt-2">
                            {customer?.name || '顧客未設定'}
                          </Text>
                          <View className="mt-2">
                            <View className="flex-row items-center">
                              <IconSymbol name="location.fill" size={14} color={colors.success} />
                              <Text className="text-sm text-muted ml-1 flex-1" numberOfLines={1}>
                                {dispatch.pickup.address}
                              </Text>
                            </View>
                            <View className="flex-row items-center mt-1">
                              <IconSymbol name="location.fill" size={14} color={colors.error} />
                              <Text className="text-sm text-muted ml-1 flex-1" numberOfLines={1}>
                                {dispatch.dropoff.address}
                              </Text>
                            </View>
                          </View>
                        </View>
                        <View className="items-end">
                          <View className="flex-row items-center">
                            <IconSymbol name="car.fill" size={16} color={colors.muted} />
                            <Text className="text-sm text-muted ml-1">
                              {driver?.name || '未割当'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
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
