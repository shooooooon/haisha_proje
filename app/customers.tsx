import {
  Text,
  View,
  TouchableOpacity,
  FlatList,
  TextInput,
  Modal,
  StyleSheet,
  Alert,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import { useState, useMemo, useCallback } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";
import { Customer } from "@/types";

export default function CustomersScreen() {
  const router = useRouter();
  const colors = useColors();
  const { customers, addCustomer, updateCustomer, deleteCustomer, dispatches } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
  });
  const [editCustomer, setEditCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
  });

  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) return customers;
    const query = searchQuery.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.includes(query) ||
        (c.email && c.email.toLowerCase().includes(query))
    );
  }, [customers, searchQuery]);

  // 顧客の配車回数を取得
  const getDispatchCount = useCallback((customerId: string) => {
    return dispatches.filter(d => d.customerId === customerId).length;
  }, [dispatches]);

  const handleAddCustomer = useCallback(async () => {
    if (!newCustomer.name.trim() || !newCustomer.phone.trim()) return;

    await addCustomer({
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim(),
      email: newCustomer.email.trim() || undefined,
      notes: newCustomer.notes.trim() || undefined,
    });

    setNewCustomer({ name: '', phone: '', email: '', notes: '' });
    setShowAddModal(false);
  }, [newCustomer, addCustomer]);

  const handleEditCustomer = useCallback((customer: Customer) => {
    setEditCustomer({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      notes: customer.notes || '',
    });
    setShowDetailModal(false);
    setShowEditModal(true);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!selectedCustomer || !editCustomer.name.trim() || !editCustomer.phone.trim()) return;

    await updateCustomer({
      ...selectedCustomer,
      name: editCustomer.name.trim(),
      phone: editCustomer.phone.trim(),
      email: editCustomer.email.trim() || undefined,
      notes: editCustomer.notes.trim() || undefined,
    });

    setShowEditModal(false);
    setSelectedCustomer(null);
  }, [selectedCustomer, editCustomer, updateCustomer]);

  const handleDeleteCustomer = useCallback((customer: Customer) => {
    const dispatchCount = getDispatchCount(customer.id);
    const message = dispatchCount > 0
      ? `${customer.name}を削除してもよろしいですか？\n\n関連する配車データ（${dispatchCount}件）がある場合、顧客名が表示されなくなります。`
      : `${customer.name}を削除してもよろしいですか？`;

    Alert.alert(
      '顧客を削除',
      message,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            await deleteCustomer(customer.id);
            setShowDetailModal(false);
            setSelectedCustomer(null);
          },
        },
      ]
    );
  }, [deleteCustomer, getDispatchCount]);

  const handleCallCustomer = useCallback((phone: string) => {
    Linking.openURL(`tel:${phone.replace(/-/g, '')}`);
  }, []);

  const renderCustomerItem = ({ item }: { item: Customer }) => {
    const dispatchCount = getDispatchCount(item.id);

    return (
      <TouchableOpacity
        onPress={() => {
          setSelectedCustomer(item);
          setShowDetailModal(true);
        }}
        className="bg-surface rounded-xl p-4 border border-border mb-3"
        style={styles.customerCard}
      >
        <View className="flex-row items-center">
          <View className="w-12 h-12 rounded-full items-center justify-center mr-3 bg-primary/20">
            <IconSymbol name="person.fill" size={24} color={colors.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-foreground font-semibold text-base">{item.name}</Text>
            <TouchableOpacity
              onPress={() => handleCallCustomer(item.phone)}
              className="flex-row items-center mt-1"
            >
              <IconSymbol name="phone.fill" size={12} color={colors.primary} />
              <Text className="text-sm text-primary ml-1 underline">{item.phone}</Text>
            </TouchableOpacity>
            {item.email && (
              <View className="flex-row items-center mt-1">
                <IconSymbol name="envelope.fill" size={12} color={colors.muted} />
                <Text className="text-sm text-muted ml-1">{item.email}</Text>
              </View>
            )}
          </View>
          {dispatchCount > 0 && (
            <View className="bg-primary/10 px-2 py-1 rounded">
              <Text className="text-xs text-primary">{dispatchCount}回利用</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="flex-1 px-4">
        {/* Header */}
        <View className="flex-row items-center justify-between py-3">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-foreground">顧客管理</Text>
          <TouchableOpacity
            onPress={() => setShowAddModal(true)}
            className="bg-primary rounded-full p-2"
          >
            <IconSymbol name="plus.circle.fill" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-surface rounded-xl px-4 py-3 mb-4 border border-border">
          <IconSymbol name="magnifyingglass" size={20} color={colors.muted} />
          <TextInput
            className="flex-1 ml-2 text-foreground"
            placeholder="名前、電話番号、メールで検索"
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

        {/* Stats */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1 bg-surface rounded-xl p-3 border border-border items-center">
            <Text className="text-2xl font-bold text-primary">{customers.length}</Text>
            <Text className="text-xs text-muted">登録顧客数</Text>
          </View>
          <View className="flex-1 bg-surface rounded-xl p-3 border border-border items-center">
            <Text className="text-2xl font-bold text-success">{dispatches.length}</Text>
            <Text className="text-xs text-muted">総配車数</Text>
          </View>
        </View>

        {/* Customer List */}
        {filteredCustomers.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <IconSymbol name="person.2.fill" size={48} color={colors.muted} />
            <Text className="text-muted mt-2">
              {searchQuery ? '該当する顧客が見つかりません' : '顧客が登録されていません'}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                onPress={() => setShowAddModal(true)}
                className="mt-3 bg-primary px-4 py-2 rounded-lg"
              >
                <Text className="text-background font-medium">顧客を追加</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredCustomers}
            renderItem={renderCustomerItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Customer Detail Modal */}
      <Modal
        visible={showDetailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <TouchableOpacity
          className="flex-1 bg-black/50 items-center justify-center"
          activeOpacity={1}
          onPress={() => setShowDetailModal(false)}
        >
          <View className="bg-background rounded-2xl p-6 mx-6 w-full max-w-sm">
            <View className="items-center mb-4">
              <View className="w-16 h-16 rounded-full items-center justify-center bg-primary/20 mb-3">
                <IconSymbol name="person.fill" size={32} color={colors.primary} />
              </View>
              <Text className="text-xl font-bold text-foreground">
                {selectedCustomer?.name}
              </Text>
            </View>

            <View className="gap-3 mb-4">
              <TouchableOpacity
                onPress={() => selectedCustomer && handleCallCustomer(selectedCustomer.phone)}
                className="flex-row items-center p-3 bg-surface rounded-xl"
              >
                <IconSymbol name="phone.fill" size={20} color={colors.primary} />
                <Text className="text-primary ml-3 underline">{selectedCustomer?.phone}</Text>
              </TouchableOpacity>

              {selectedCustomer?.email && (
                <View className="flex-row items-center p-3 bg-surface rounded-xl">
                  <IconSymbol name="envelope.fill" size={20} color={colors.muted} />
                  <Text className="text-foreground ml-3">{selectedCustomer.email}</Text>
                </View>
              )}

              {selectedCustomer?.notes && (
                <View className="p-3 bg-surface rounded-xl">
                  <Text className="text-sm text-muted mb-1">メモ</Text>
                  <Text className="text-foreground">{selectedCustomer.notes}</Text>
                </View>
              )}

              <View className="flex-row items-center p-3 bg-surface rounded-xl">
                <IconSymbol name="car.fill" size={20} color={colors.muted} />
                <Text className="text-foreground ml-3">
                  配車利用回数: {selectedCustomer && getDispatchCount(selectedCustomer.id)}回
                </Text>
              </View>
            </View>

            {/* 編集・削除ボタン */}
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => selectedCustomer && handleEditCustomer(selectedCustomer)}
                className="flex-1 flex-row items-center justify-center py-3 rounded-xl bg-primary/10"
              >
                <IconSymbol name="pencil" size={16} color={colors.primary} />
                <Text className="text-primary font-medium ml-2">編集</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => selectedCustomer && handleDeleteCustomer(selectedCustomer)}
                className="flex-1 flex-row items-center justify-center py-3 rounded-xl bg-error/10"
              >
                <IconSymbol name="trash.fill" size={16} color={colors.error} />
                <Text className="text-error font-medium ml-2">削除</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setShowDetailModal(false)}
              className="mt-4 py-3 items-center"
            >
              <Text className="text-muted font-medium">閉じる</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Add Customer Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-foreground mb-4">
              新規顧客登録
            </Text>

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
                  placeholder="090-1234-5678"
                  placeholderTextColor={colors.muted}
                  value={newCustomer.phone}
                  onChangeText={(text) => setNewCustomer({ ...newCustomer, phone: text })}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">メールアドレス</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="example@email.com"
                  placeholderTextColor={colors.muted}
                  value={newCustomer.email}
                  onChangeText={(text) => setNewCustomer({ ...newCustomer, email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">メモ</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="備考やメモを入力（任意）"
                  placeholderTextColor={colors.muted}
                  value={newCustomer.notes}
                  onChangeText={(text) => setNewCustomer({ ...newCustomer, notes: text })}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                  style={{ minHeight: 60 }}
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
                onPress={handleAddCustomer}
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

      {/* Edit Customer Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-3xl p-6">
            <Text className="text-xl font-bold text-foreground mb-4">
              顧客情報を編集
            </Text>

            <View className="gap-4">
              <View>
                <Text className="text-sm text-muted mb-1">名前 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="顧客名を入力"
                  placeholderTextColor={colors.muted}
                  value={editCustomer.name}
                  onChangeText={(text) => setEditCustomer({ ...editCustomer, name: text })}
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">電話番号 *</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="090-1234-5678"
                  placeholderTextColor={colors.muted}
                  value={editCustomer.phone}
                  onChangeText={(text) => setEditCustomer({ ...editCustomer, phone: text })}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">メールアドレス</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="example@email.com"
                  placeholderTextColor={colors.muted}
                  value={editCustomer.email}
                  onChangeText={(text) => setEditCustomer({ ...editCustomer, email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text className="text-sm text-muted mb-1">メモ</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="備考やメモを入力（任意）"
                  placeholderTextColor={colors.muted}
                  value={editCustomer.notes}
                  onChangeText={(text) => setEditCustomer({ ...editCustomer, notes: text })}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                  style={{ minHeight: 60 }}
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
                style={{ opacity: editCustomer.name && editCustomer.phone ? 1 : 0.5 }}
                disabled={!editCustomer.name || !editCustomer.phone}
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
  customerCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
});
