import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Platform,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useState, useCallback, useMemo, useEffect } from "react";
import DateTimePicker from "@react-native-community/datetimepicker";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";
import { Driver, Customer, DRIVER_STATUS_COLORS, DRIVER_STATUS_LABELS } from "@/types";

export default function EditDispatchScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { drivers, customers, getDispatchById, getDriverById, getCustomerById, updateDispatch, addCustomer } = useData();

  const dispatch = useMemo(() => getDispatchById(id || ''), [id, getDispatchById]);

  const [datetime, setDatetime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [showDriverPicker, setShowDriverPicker] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 初期値を設定
  useEffect(() => {
    if (dispatch) {
      setDatetime(new Date(dispatch.datetime));
      setSelectedDriver(getDriverById(dispatch.driverId) || null);
      setSelectedCustomer(getCustomerById(dispatch.customerId) || null);
      setPickupAddress(dispatch.pickup.address);
      setDropoffAddress(dispatch.dropoff.address);
      setNotes(dispatch.notes || '');
    }
  }, [dispatch, getDriverById, getCustomerById]);

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const newDatetime = new Date(datetime);
      newDatetime.setFullYear(selectedDate.getFullYear());
      newDatetime.setMonth(selectedDate.getMonth());
      newDatetime.setDate(selectedDate.getDate());
      setDatetime(newDatetime);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const newDatetime = new Date(datetime);
      newDatetime.setHours(selectedTime.getHours());
      newDatetime.setMinutes(selectedTime.getMinutes());
      setDatetime(newDatetime);
    }
  };

  const handleAddNewCustomer = useCallback(async () => {
    if (!newCustomer.name.trim() || !newCustomer.phone.trim()) return;

    const customer = await addCustomer({
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim(),
    });

    setSelectedCustomer(customer);
    setNewCustomer({ name: '', phone: '' });
    setShowNewCustomerModal(false);
  }, [newCustomer, addCustomer]);

  const handleSubmit = useCallback(async () => {
    if (!dispatch || !selectedDriver || !selectedCustomer || !pickupAddress.trim() || !dropoffAddress.trim()) {
      Alert.alert('入力エラー', '必須項目をすべて入力してください');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateDispatch({
        ...dispatch,
        driverId: selectedDriver.id,
        customerId: selectedCustomer.id,
        datetime: datetime.toISOString(),
        pickup: { address: pickupAddress.trim() },
        dropoff: { address: dropoffAddress.trim() },
        notes: notes.trim() || undefined,
      });

      Alert.alert('完了', '配車を更新しました', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('エラー', '配車の更新に失敗しました');
    } finally {
      setIsSubmitting(false);
    }
  }, [dispatch, selectedDriver, selectedCustomer, pickupAddress, dropoffAddress, datetime, notes, updateDispatch, router]);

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

  const isFormValid = selectedDriver && selectedCustomer && pickupAddress.trim() && dropoffAddress.trim();

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="flex-1">
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text className="text-lg font-semibold text-foreground">配車を編集</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          <View className="py-4 gap-4">
            {/* Date & Time */}
            <View>
              <Text className="text-sm font-medium text-muted mb-2">日時 *</Text>
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  className="flex-1 flex-row items-center bg-surface border border-border rounded-xl px-4 py-3"
                >
                  <IconSymbol name="calendar" size={20} color={colors.muted} />
                  <Text className="text-foreground ml-2">
                    {datetime.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowTimePicker(true)}
                  className="flex-row items-center bg-surface border border-border rounded-xl px-4 py-3"
                >
                  <IconSymbol name="clock.fill" size={20} color={colors.muted} />
                  <Text className="text-foreground ml-2">
                    {datetime.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Driver Selection */}
            <View>
              <Text className="text-sm font-medium text-muted mb-2">ドライバー *</Text>
              <TouchableOpacity
                onPress={() => setShowDriverPicker(true)}
                className="flex-row items-center bg-surface border border-border rounded-xl px-4 py-3"
              >
                <IconSymbol name="car.fill" size={20} color={colors.muted} />
                <Text className={`flex-1 ml-2 ${selectedDriver ? 'text-foreground' : 'text-muted'}`}>
                  {selectedDriver ? selectedDriver.name : 'ドライバーを選択'}
                </Text>
                {selectedDriver && (
                  <View
                    className="px-2 py-1 rounded"
                    style={{ backgroundColor: DRIVER_STATUS_COLORS[selectedDriver.status] + '20' }}
                  >
                    <Text
                      className="text-xs"
                      style={{ color: DRIVER_STATUS_COLORS[selectedDriver.status] }}
                    >
                      {DRIVER_STATUS_LABELS[selectedDriver.status]}
                    </Text>
                  </View>
                )}
                <IconSymbol name="chevron.right" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            {/* Customer Selection */}
            <View>
              <Text className="text-sm font-medium text-muted mb-2">顧客 *</Text>
              <TouchableOpacity
                onPress={() => setShowCustomerPicker(true)}
                className="flex-row items-center bg-surface border border-border rounded-xl px-4 py-3"
              >
                <IconSymbol name="person.fill" size={20} color={colors.muted} />
                <Text className={`flex-1 ml-2 ${selectedCustomer ? 'text-foreground' : 'text-muted'}`}>
                  {selectedCustomer ? selectedCustomer.name : '顧客を選択'}
                </Text>
                <IconSymbol name="chevron.right" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            {/* Pickup Address */}
            <View>
              <Text className="text-sm font-medium text-muted mb-2">出発地 *</Text>
              <View className="flex-row items-center bg-surface border border-border rounded-xl px-4 py-3">
                <IconSymbol name="location.fill" size={20} color={colors.success} />
                <TextInput
                  className="flex-1 ml-2 text-foreground"
                  placeholder="出発地の住所を入力"
                  placeholderTextColor={colors.muted}
                  value={pickupAddress}
                  onChangeText={setPickupAddress}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Dropoff Address */}
            <View>
              <Text className="text-sm font-medium text-muted mb-2">目的地 *</Text>
              <View className="flex-row items-center bg-surface border border-border rounded-xl px-4 py-3">
                <IconSymbol name="location.fill" size={20} color={colors.error} />
                <TextInput
                  className="flex-1 ml-2 text-foreground"
                  placeholder="目的地の住所を入力"
                  placeholderTextColor={colors.muted}
                  value={dropoffAddress}
                  onChangeText={setDropoffAddress}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Notes */}
            <View>
              <Text className="text-sm font-medium text-muted mb-2">メモ</Text>
              <TextInput
                className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                placeholder="備考やメモを入力（任意）"
                placeholderTextColor={colors.muted}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={{ minHeight: 80 }}
              />
            </View>
          </View>
        </ScrollView>

        {/* Submit Button */}
        <View className="px-4 py-4 border-t border-border">
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!isFormValid || isSubmitting}
            className="bg-primary rounded-xl py-4 items-center"
            style={{ opacity: isFormValid && !isSubmitting ? 1 : 0.5 }}
          >
            <Text className="text-background font-semibold text-base">
              {isSubmitting ? '更新中...' : '変更を保存'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={datetime}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
        />
      )}

      {/* Time Picker */}
      {showTimePicker && (
        <DateTimePicker
          value={datetime}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleTimeChange}
        />
      )}

      {/* Driver Picker Modal */}
      <Modal
        visible={showDriverPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDriverPicker(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl max-h-[70%]">
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
              <Text className="text-lg font-semibold text-foreground">ドライバーを選択</Text>
              <TouchableOpacity onPress={() => setShowDriverPicker(false)}>
                <IconSymbol name="xmark.circle.fill" size={24} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4">
              {drivers.map((driver) => (
                <TouchableOpacity
                  key={driver.id}
                  onPress={() => {
                    setSelectedDriver(driver);
                    setShowDriverPicker(false);
                  }}
                  className="flex-row items-center py-4 border-b border-border"
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: DRIVER_STATUS_COLORS[driver.status] + '20' }}
                  >
                    <IconSymbol name="person.fill" size={20} color={DRIVER_STATUS_COLORS[driver.status]} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{driver.name}</Text>
                    <Text className="text-sm text-muted">{driver.vehicle.model}</Text>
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
                  {selectedDriver?.id === driver.id && (
                    <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Customer Picker Modal */}
      <Modal
        visible={showCustomerPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCustomerPicker(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl max-h-[70%]">
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
              <Text className="text-lg font-semibold text-foreground">顧客を選択</Text>
              <TouchableOpacity onPress={() => setShowCustomerPicker(false)}>
                <IconSymbol name="xmark.circle.fill" size={24} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4">
              <TouchableOpacity
                onPress={() => {
                  setShowCustomerPicker(false);
                  setShowNewCustomerModal(true);
                }}
                className="flex-row items-center py-4 border-b border-border"
              >
                <View className="w-10 h-10 rounded-full items-center justify-center mr-3 bg-primary/20">
                  <IconSymbol name="plus.circle.fill" size={20} color={colors.primary} />
                </View>
                <Text className="text-primary font-medium">新規顧客を追加</Text>
              </TouchableOpacity>
              {customers.map((customer) => (
                <TouchableOpacity
                  key={customer.id}
                  onPress={() => {
                    setSelectedCustomer(customer);
                    setShowCustomerPicker(false);
                  }}
                  className="flex-row items-center py-4 border-b border-border"
                >
                  <View className="w-10 h-10 rounded-full items-center justify-center mr-3 bg-surface">
                    <IconSymbol name="person.fill" size={20} color={colors.muted} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{customer.name}</Text>
                    <Text className="text-sm text-muted">{customer.phone}</Text>
                  </View>
                  {selectedCustomer?.id === customer.id && (
                    <IconSymbol name="checkmark.circle.fill" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* New Customer Modal */}
      <Modal
        visible={showNewCustomerModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNewCustomerModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-foreground mb-4">新規顧客登録</Text>

            <View className="gap-4">
              <View>
                <Text className="text-sm text-muted mb-1">名前 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="顧客名を入力"
                  placeholderTextColor={colors.muted}
                  value={newCustomer.name}
                  onChangeText={(text) => setNewCustomer({ ...newCustomer, name: text })}
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">電話番号 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="電話番号を入力"
                  placeholderTextColor={colors.muted}
                  value={newCustomer.phone}
                  onChangeText={(text) => setNewCustomer({ ...newCustomer, phone: text })}
                  keyboardType="phone-pad"
                  returnKeyType="done"
                  onSubmitEditing={handleAddNewCustomer}
                />
              </View>
            </View>

            <View className="flex-row gap-3 mt-6">
              <TouchableOpacity
                onPress={() => setShowNewCustomerModal(false)}
                className="flex-1 py-4 rounded-xl border border-border items-center"
              >
                <Text className="text-foreground font-medium">キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddNewCustomer}
                className="flex-1 py-4 rounded-xl bg-primary items-center"
                style={{ opacity: newCustomer.name && newCustomer.phone ? 1 : 0.5 }}
                disabled={!newCustomer.name || !newCustomer.phone}
              >
                <Text className="text-background font-medium">登録</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
