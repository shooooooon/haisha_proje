import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  StyleSheet,
  Linking,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useState, useMemo, useCallback } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";
import {
  DispatchStatus,
  DISPATCH_STATUS_COLORS,
  DISPATCH_STATUS_LABELS,
  DRIVER_STATUS_COLORS,
  DRIVER_STATUS_LABELS,
} from "@/types";

export default function DispatchDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { getDispatchById, getDriverById, getCustomerById, updateDispatchStatus, deleteDispatch } = useData();

  const [showStatusModal, setShowStatusModal] = useState(false);

  const dispatch = useMemo(() => getDispatchById(id || ''), [id, getDispatchById]);
  const driver = useMemo(() => dispatch ? getDriverById(dispatch.driverId) : undefined, [dispatch, getDriverById]);
  const customer = useMemo(() => dispatch ? getCustomerById(dispatch.customerId) : undefined, [dispatch, getCustomerById]);

  const handleStatusChange = useCallback(async (status: DispatchStatus) => {
    if (dispatch) {
      await updateDispatchStatus(dispatch.id, status);
      setShowStatusModal(false);
    }
  }, [dispatch, updateDispatchStatus]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      '配車を削除',
      'この配車を削除してもよろしいですか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            if (dispatch) {
              await deleteDispatch(dispatch.id);
              router.back();
            }
          },
        },
      ]
    );
  }, [dispatch, deleteDispatch, router]);

  if (!dispatch) {
    return (
      <ScreenContainer edges={["top", "left", "right", "bottom"]}>
        <View className="flex-1 items-center justify-center">
          <IconSymbol name="xmark.circle.fill" size={48} color={colors.error} />
          <Text className="text-foreground mt-4">配車が見つかりません</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            className="mt-4 bg-primary px-6 py-3 rounded-xl"
          >
            <Text className="text-background font-medium">戻る</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const datetime = new Date(dispatch.datetime);
  const statusOptions: DispatchStatus[] = ['scheduled', 'in_progress', 'completed', 'cancelled'];

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="flex-1">
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text className="text-lg font-semibold text-foreground">配車詳細</Text>
          <View className="flex-row">
            <TouchableOpacity onPress={() => router.push(`/dispatch/edit/${id}`)} className="p-2">
              <IconSymbol name="pencil" size={24} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} className="p-2">
              <IconSymbol name="trash.fill" size={24} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="p-4 gap-4">
            {/* Status Card */}
            <TouchableOpacity
              onPress={() => setShowStatusModal(true)}
              className="bg-surface rounded-xl p-4 border border-border"
              style={styles.card}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-sm text-muted">ステータス</Text>
                <IconSymbol name="pencil" size={16} color={colors.muted} />
              </View>
              <View className="flex-row items-center mt-2">
                <View
                  className="w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: DISPATCH_STATUS_COLORS[dispatch.status] }}
                />
                <Text
                  className="text-xl font-bold"
                  style={{ color: DISPATCH_STATUS_COLORS[dispatch.status] }}
                >
                  {DISPATCH_STATUS_LABELS[dispatch.status]}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Date & Time */}
            <View className="bg-surface rounded-xl p-4 border border-border" style={styles.card}>
              <Text className="text-sm text-muted mb-2">日時</Text>
              <View className="flex-row items-center">
                <IconSymbol name="calendar" size={20} color={colors.primary} />
                <Text className="text-foreground font-medium ml-2">
                  {datetime.toLocaleDateString('ja-JP', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    weekday: 'long',
                  })}
                </Text>
              </View>
              <View className="flex-row items-center mt-2">
                <IconSymbol name="clock.fill" size={20} color={colors.primary} />
                <Text className="text-foreground font-medium ml-2">
                  {datetime.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>

            {/* Customer Info */}
            <View className="bg-surface rounded-xl p-4 border border-border" style={styles.card}>
              <Text className="text-sm text-muted mb-2">顧客情報</Text>
              <View className="flex-row items-center">
                <View className="w-10 h-10 rounded-full bg-primary/20 items-center justify-center mr-3">
                  <IconSymbol name="person.fill" size={20} color={colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-medium">{customer?.name || '未設定'}</Text>
                  {customer?.phone && (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`tel:${customer.phone.replace(/-/g, '')}`)}
                      className="flex-row items-center mt-1"
                    >
                      <IconSymbol name="phone.fill" size={14} color={colors.primary} />
                      <Text className="text-sm text-primary ml-1 underline">{customer.phone}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            {/* Driver Info */}
            <View className="bg-surface rounded-xl p-4 border border-border" style={styles.card}>
              <Text className="text-sm text-muted mb-2">ドライバー</Text>
              {driver ? (
                <View className="flex-row items-center">
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: DRIVER_STATUS_COLORS[driver.status] + '20' }}
                  >
                    <IconSymbol name="car.fill" size={20} color={DRIVER_STATUS_COLORS[driver.status]} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{driver.name}</Text>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`tel:${driver.phone.replace(/-/g, '')}`)}
                      className="flex-row items-center mt-1"
                    >
                      <IconSymbol name="phone.fill" size={12} color={colors.primary} />
                      <Text className="text-sm text-primary ml-1 underline">{driver.phone}</Text>
                    </TouchableOpacity>
                    <View className="flex-row items-center mt-1">
                      <Text className="text-sm text-muted">{driver.vehicle.model}</Text>
                      <Text className="text-sm text-muted mx-1">•</Text>
                      <Text className="text-sm text-muted">{driver.vehicle.plate}</Text>
                    </View>
                  </View>
                  <View
                    className="px-2 py-1 rounded"
                    style={{ backgroundColor: DRIVER_STATUS_COLORS[driver.status] + '20' }}
                  >
                    <Text
                      className="text-xs"
                      style={{ color: DRIVER_STATUS_COLORS[driver.status] }}
                    >
                      {DRIVER_STATUS_LABELS[driver.status]}
                    </Text>
                  </View>
                </View>
              ) : (
                <Text className="text-muted">ドライバー未割当</Text>
              )}
            </View>

            {/* Route Info */}
            <View className="bg-surface rounded-xl p-4 border border-border" style={styles.card}>
              <Text className="text-sm text-muted mb-3">ルート</Text>
              <View className="flex-row">
                <View className="items-center mr-3">
                  <View className="w-3 h-3 rounded-full bg-success" />
                  <View className="w-0.5 flex-1 bg-border my-1" />
                  <View className="w-3 h-3 rounded-full bg-error" />
                </View>
                <View className="flex-1">
                  <View className="mb-4">
                    <Text className="text-xs text-muted mb-1">出発地</Text>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(dispatch.pickup.address)}`)}
                    >
                      <Text className="text-primary underline">{dispatch.pickup.address}</Text>
                    </TouchableOpacity>
                  </View>
                  <View>
                    <Text className="text-xs text-muted mb-1">目的地</Text>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(dispatch.dropoff.address)}`)}
                    >
                      <Text className="text-primary underline">{dispatch.dropoff.address}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              {/* ルート検索ボタン */}
              <TouchableOpacity
                onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(dispatch.pickup.address)}&destination=${encodeURIComponent(dispatch.dropoff.address)}`)}
                className="mt-3 flex-row items-center justify-center bg-primary/10 py-2 rounded-lg"
              >
                <IconSymbol name="arrow.triangle.turn.up.right.diamond.fill" size={16} color={colors.primary} />
                <Text className="text-primary font-medium ml-2">ルート案内を開く</Text>
              </TouchableOpacity>
            </View>

            {/* Notes */}
            {dispatch.notes && (
              <View className="bg-surface rounded-xl p-4 border border-border" style={styles.card}>
                <Text className="text-sm text-muted mb-2">メモ</Text>
                <Text className="text-foreground">{dispatch.notes}</Text>
              </View>
            )}

            {/* Calendar Sync Status */}
            <View className="bg-surface rounded-xl p-4 border border-border" style={styles.card}>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <IconSymbol name="calendar" size={20} color={colors.muted} />
                  <Text className="text-muted ml-2">Googleカレンダー</Text>
                </View>
                {dispatch.calendarEventId ? (
                  <View className="flex-row items-center">
                    <IconSymbol name="checkmark.circle.fill" size={16} color={colors.success} />
                    <Text className="text-success text-sm ml-1">同期済み</Text>
                  </View>
                ) : (
                  <Text className="text-muted text-sm">未同期</Text>
                )}
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Quick Actions */}
        <View className="flex-row gap-3 px-4 py-4 border-t border-border">
          {dispatch.status === 'scheduled' && (
            <TouchableOpacity
              onPress={() => handleStatusChange('in_progress')}
              className="flex-1 py-4 rounded-xl items-center"
              style={{ backgroundColor: DISPATCH_STATUS_COLORS.in_progress }}
            >
              <Text className="text-background font-semibold">配車開始</Text>
            </TouchableOpacity>
          )}
          {dispatch.status === 'in_progress' && (
            <TouchableOpacity
              onPress={() => handleStatusChange('completed')}
              className="flex-1 py-4 rounded-xl items-center"
              style={{ backgroundColor: DISPATCH_STATUS_COLORS.completed }}
            >
              <Text className="text-background font-semibold">完了</Text>
            </TouchableOpacity>
          )}
          {(dispatch.status === 'scheduled' || dispatch.status === 'in_progress') && (
            <TouchableOpacity
              onPress={() => handleStatusChange('cancelled')}
              className="flex-1 py-4 rounded-xl items-center border border-error"
            >
              <Text className="text-error font-semibold">キャンセル</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Status Change Modal */}
      <Modal
        visible={showStatusModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStatusModal(false)}
      >
        <TouchableOpacity
          className="flex-1 bg-black/50 items-center justify-center"
          activeOpacity={1}
          onPress={() => setShowStatusModal(false)}
        >
          <View className="bg-background rounded-2xl p-6 mx-6 w-full max-w-sm">
            <Text className="text-xl font-bold text-foreground mb-4">
              ステータス変更
            </Text>
            
            <View className="gap-2">
              {statusOptions.map((status) => (
                <TouchableOpacity
                  key={status}
                  onPress={() => handleStatusChange(status)}
                  className="flex-row items-center p-4 rounded-xl border"
                  style={{
                    backgroundColor:
                      dispatch.status === status
                        ? DISPATCH_STATUS_COLORS[status] + '20'
                        : 'transparent',
                    borderColor:
                      dispatch.status === status
                        ? DISPATCH_STATUS_COLORS[status]
                        : colors.border,
                  }}
                >
                  <View
                    className="w-4 h-4 rounded-full mr-3"
                    style={{ backgroundColor: DISPATCH_STATUS_COLORS[status] }}
                  />
                  <Text className="text-foreground font-medium flex-1">
                    {DISPATCH_STATUS_LABELS[status]}
                  </Text>
                  {dispatch.status === status && (
                    <IconSymbol name="checkmark.circle.fill" size={20} color={DISPATCH_STATUS_COLORS[status]} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => setShowStatusModal(false)}
              className="mt-4 py-3 items-center"
            >
              <Text className="text-muted font-medium">キャンセル</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
});
