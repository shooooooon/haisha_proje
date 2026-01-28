import { Text, View, TouchableOpacity, FlatList, TextInput, Modal, StyleSheet, Alert, Linking } from "react-native";
import { useState, useMemo, useCallback } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";
import {
  Driver,
  DriverStatus,
  DRIVER_STATUS_COLORS,
  DRIVER_STATUS_LABELS,
} from "@/types";

export default function DriversScreen() {
  const colors = useColors();
  const { drivers, addDriver, updateDriver, updateDriverStatus, deleteDriver } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newDriver, setNewDriver] = useState({
    name: '',
    phone: '',
    plate: '',
    model: '',
  });
  const [editDriver, setEditDriver] = useState({
    name: '',
    phone: '',
    plate: '',
    model: '',
  });

  const filteredDrivers = useMemo(() => {
    if (!searchQuery.trim()) return drivers;
    const query = searchQuery.toLowerCase();
    return drivers.filter(
      (d) =>
        d.name.toLowerCase().includes(query) ||
        d.phone.includes(query) ||
        d.vehicle.plate.toLowerCase().includes(query)
    );
  }, [drivers, searchQuery]);

  const handleStatusChange = useCallback(async (status: DriverStatus) => {
    if (selectedDriver) {
      await updateDriverStatus(selectedDriver.id, status);
      setShowStatusModal(false);
      setSelectedDriver(null);
    }
  }, [selectedDriver, updateDriverStatus]);

  const handleAddDriver = useCallback(async () => {
    if (!newDriver.name.trim() || !newDriver.phone.trim()) return;
    
    await addDriver({
      name: newDriver.name.trim(),
      phone: newDriver.phone.trim(),
      vehicle: {
        plate: newDriver.plate.trim() || '未登録',
        model: newDriver.model.trim() || '未登録',
      },
      status: 'off',
    });
    
    setNewDriver({ name: '', phone: '', plate: '', model: '' });
    setShowAddModal(false);
  }, [newDriver, addDriver]);

  const handleDeleteDriver = useCallback((driver: Driver) => {
    Alert.alert(
      'ドライバーを削除',
      `${driver.name}を削除してもよろしいですか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            await deleteDriver(driver.id);
            setShowStatusModal(false);
            setSelectedDriver(null);
          },
        },
      ]
    );
  }, [deleteDriver]);

  const handleEditDriver = useCallback((driver: Driver) => {
    setEditDriver({
      name: driver.name,
      phone: driver.phone,
      plate: driver.vehicle.plate,
      model: driver.vehicle.model,
    });
    setShowStatusModal(false);
    setShowEditModal(true);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!selectedDriver || !editDriver.name.trim() || !editDriver.phone.trim()) return;

    await updateDriver({
      ...selectedDriver,
      name: editDriver.name.trim(),
      phone: editDriver.phone.trim(),
      vehicle: {
        plate: editDriver.plate.trim() || '未登録',
        model: editDriver.model.trim() || '未登録',
      },
    });

    setShowEditModal(false);
    setSelectedDriver(null);
  }, [selectedDriver, editDriver, updateDriver]);

  const handleCallDriver = useCallback((phone: string) => {
    Linking.openURL(`tel:${phone.replace(/-/g, '')}`);
  }, []);

  const renderDriverItem = ({ item }: { item: Driver }) => (
    <TouchableOpacity
      onPress={() => {
        setSelectedDriver(item);
        setShowStatusModal(true);
      }}
      className="bg-surface rounded-xl p-4 border border-border mb-3"
      style={styles.driverCard}
    >
      <View className="flex-row items-center">
        <View
          className="w-12 h-12 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: DRIVER_STATUS_COLORS[item.status] + '20' }}
        >
          <IconSymbol name="person.fill" size={24} color={DRIVER_STATUS_COLORS[item.status]} />
        </View>
        <View className="flex-1">
          <Text className="text-foreground font-semibold text-base">{item.name}</Text>
          <TouchableOpacity
            onPress={() => handleCallDriver(item.phone)}
            className="flex-row items-center mt-1"
          >
            <IconSymbol name="phone.fill" size={12} color={colors.primary} />
            <Text className="text-sm text-primary ml-1 underline">{item.phone}</Text>
          </TouchableOpacity>
          <View className="flex-row items-center mt-1">
            <IconSymbol name="car.fill" size={12} color={colors.muted} />
            <Text className="text-sm text-muted ml-1">
              {item.vehicle.model} ({item.vehicle.plate})
            </Text>
          </View>
        </View>
        <View
          className="px-3 py-1.5 rounded-full"
          style={{ backgroundColor: DRIVER_STATUS_COLORS[item.status] + '20' }}
        >
          <Text
            className="text-xs font-medium"
            style={{ color: DRIVER_STATUS_COLORS[item.status] }}
          >
            {DRIVER_STATUS_LABELS[item.status]}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const statusOptions: DriverStatus[] = ['available', 'dispatched', 'break', 'off'];

  return (
    <ScreenContainer className="px-4 pt-2">
      <View className="flex-1">
        {/* Header */}
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-2xl font-bold text-foreground">ドライバー</Text>
          <TouchableOpacity
            onPress={() => setShowAddModal(true)}
            className="bg-primary rounded-full p-3"
            style={styles.addButton}
          >
            <IconSymbol name="plus.circle.fill" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-surface rounded-xl px-4 py-3 mb-4 border border-border">
          <IconSymbol name="magnifyingglass" size={20} color={colors.muted} />
          <TextInput
            className="flex-1 ml-2 text-foreground"
            placeholder="名前、電話番号、車両番号で検索"
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="done"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <IconSymbol name="xmark.circle.fill" size={20} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Driver Stats */}
        <View className="flex-row gap-2 mb-4">
          {statusOptions.map((status) => {
            const count = drivers.filter((d) => d.status === status).length;
            return (
              <View
                key={status}
                className="flex-1 items-center py-2 rounded-lg"
                style={{ backgroundColor: DRIVER_STATUS_COLORS[status] + '15' }}
              >
                <Text
                  className="text-lg font-bold"
                  style={{ color: DRIVER_STATUS_COLORS[status] }}
                >
                  {count}
                </Text>
                <Text className="text-xs text-muted">{DRIVER_STATUS_LABELS[status]}</Text>
              </View>
            );
          })}
        </View>

        {/* Driver List */}
        {filteredDrivers.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <IconSymbol name="person.2.fill" size={48} color={colors.muted} />
            <Text className="text-muted mt-2">
              {searchQuery ? '該当するドライバーが見つかりません' : 'ドライバーが登録されていません'}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                onPress={() => setShowAddModal(true)}
                className="mt-3 bg-primary px-4 py-2 rounded-lg"
              >
                <Text className="text-background font-medium">ドライバーを追加</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredDrivers}
            renderItem={renderDriverItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
          />
        )}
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
            <Text className="text-xl font-bold text-foreground mb-2">
              {selectedDriver?.name}
            </Text>
            <Text className="text-muted mb-4">ステータスを選択</Text>

            <View className="gap-2">
              {statusOptions.map((status) => (
                <TouchableOpacity
                  key={status}
                  onPress={() => handleStatusChange(status)}
                  className="flex-row items-center p-4 rounded-xl border"
                  style={{
                    backgroundColor:
                      selectedDriver?.status === status
                        ? DRIVER_STATUS_COLORS[status] + '20'
                        : 'transparent',
                    borderColor:
                      selectedDriver?.status === status
                        ? DRIVER_STATUS_COLORS[status]
                        : colors.border,
                  }}
                >
                  <View
                    className="w-4 h-4 rounded-full mr-3"
                    style={{ backgroundColor: DRIVER_STATUS_COLORS[status] }}
                  />
                  <Text className="text-foreground font-medium flex-1">
                    {DRIVER_STATUS_LABELS[status]}
                  </Text>
                  {selectedDriver?.status === status && (
                    <IconSymbol name="checkmark.circle.fill" size={20} color={DRIVER_STATUS_COLORS[status]} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {/* 編集・削除ボタン */}
            <View className="flex-row gap-3 mt-4 pt-4 border-t border-border">
              <TouchableOpacity
                onPress={() => selectedDriver && handleEditDriver(selectedDriver)}
                className="flex-1 flex-row items-center justify-center py-3 rounded-xl bg-primary/10"
              >
                <IconSymbol name="pencil" size={16} color={colors.primary} />
                <Text className="text-primary font-medium ml-2">編集</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => selectedDriver && handleDeleteDriver(selectedDriver)}
                className="flex-1 flex-row items-center justify-center py-3 rounded-xl bg-error/10"
              >
                <IconSymbol name="trash.fill" size={16} color={colors.error} />
                <Text className="text-error font-medium ml-2">削除</Text>
              </TouchableOpacity>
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

      {/* Add Driver Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-foreground mb-4">
              新規ドライバー登録
            </Text>

            <View className="gap-4">
              <View>
                <Text className="text-sm text-muted mb-1">名前 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="山田 太郎"
                  placeholderTextColor={colors.muted}
                  value={newDriver.name}
                  onChangeText={(text) => setNewDriver({ ...newDriver, name: text })}
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">電話番号 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="090-1234-5678"
                  placeholderTextColor={colors.muted}
                  value={newDriver.phone}
                  onChangeText={(text) => setNewDriver({ ...newDriver, phone: text })}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">車両番号</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="品川 300 あ 1234"
                  placeholderTextColor={colors.muted}
                  value={newDriver.plate}
                  onChangeText={(text) => setNewDriver({ ...newDriver, plate: text })}
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">車種</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="トヨタ クラウン"
                  placeholderTextColor={colors.muted}
                  value={newDriver.model}
                  onChangeText={(text) => setNewDriver({ ...newDriver, model: text })}
                  returnKeyType="done"
                  onSubmitEditing={handleAddDriver}
                />
              </View>
            </View>

            <View className="flex-row gap-3 mt-6">
              <TouchableOpacity
                onPress={() => setShowAddModal(false)}
                className="flex-1 py-4 rounded-xl border border-border items-center"
              >
                <Text className="text-foreground font-medium">キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddDriver}
                className="flex-1 py-4 rounded-xl bg-primary items-center"
                style={{ opacity: newDriver.name && newDriver.phone ? 1 : 0.5 }}
                disabled={!newDriver.name || !newDriver.phone}
              >
                <Text className="text-background font-medium">登録</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* Edit Driver Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-foreground mb-4">
              ドライバー情報を編集
            </Text>

            <View className="gap-4">
              <View>
                <Text className="text-sm text-muted mb-1">名前 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="山田 太郎"
                  placeholderTextColor={colors.muted}
                  value={editDriver.name}
                  onChangeText={(text) => setEditDriver({ ...editDriver, name: text })}
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">電話番号 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="090-1234-5678"
                  placeholderTextColor={colors.muted}
                  value={editDriver.phone}
                  onChangeText={(text) => setEditDriver({ ...editDriver, phone: text })}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">車両番号</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="品川 300 あ 1234"
                  placeholderTextColor={colors.muted}
                  value={editDriver.plate}
                  onChangeText={(text) => setEditDriver({ ...editDriver, plate: text })}
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">車種</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="トヨタ クラウン"
                  placeholderTextColor={colors.muted}
                  value={editDriver.model}
                  onChangeText={(text) => setEditDriver({ ...editDriver, model: text })}
                  returnKeyType="done"
                  onSubmitEditing={handleSaveEdit}
                />
              </View>
            </View>

            <View className="flex-row gap-3 mt-6">
              <TouchableOpacity
                onPress={() => setShowEditModal(false)}
                className="flex-1 py-4 rounded-xl border border-border items-center"
              >
                <Text className="text-foreground font-medium">キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveEdit}
                className="flex-1 py-4 rounded-xl bg-primary items-center"
                style={{ opacity: editDriver.name && editDriver.phone ? 1 : 0.5 }}
                disabled={!editDriver.name || !editDriver.phone}
              >
                <Text className="text-background font-medium">保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  driverCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
});
