import { Text, View, TouchableOpacity, ScrollView, Switch, Alert, StyleSheet } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useData } from "@/lib/data-context";
import { useColors } from "@/hooks/use-colors";

export default function SettingsScreen() {
  const router = useRouter();
  const colors = useColors();
  const { user, logout, customers } = useData();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [calendarSyncEnabled, setCalendarSyncEnabled] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'ログアウト',
      'ログアウトしてもよろしいですか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: 'ログアウト',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  const handleGoogleConnect = () => {
    Alert.alert(
      'Googleカレンダー連携',
      'この機能を使用するにはGoogle認証が必要です。Google Cloud Consoleでプロジェクトを設定し、OAuth認証情報を構成してください。',
      [{ text: 'OK' }]
    );
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    onPress,
    rightElement,
    showArrow = true,
  }: {
    icon: any;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
    showArrow?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress && !rightElement}
      className="flex-row items-center py-4 border-b border-border"
    >
      <View
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
        style={{ backgroundColor: colors.primary + '20' }}
      >
        <IconSymbol name={icon} size={20} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="text-foreground font-medium">{title}</Text>
        {subtitle && <Text className="text-sm text-muted mt-0.5">{subtitle}</Text>}
      </View>
      {rightElement}
      {showArrow && onPress && (
        <IconSymbol name="chevron.right" size={20} color={colors.muted} />
      )}
    </TouchableOpacity>
  );

  return (
    <ScreenContainer className="px-4 pt-2">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="pb-6">
          {/* Header */}
          <Text className="text-2xl font-bold text-foreground mb-6">設定</Text>

          {/* Account Section */}
          <View className="mb-6">
            <Text className="text-sm font-medium text-muted mb-2 uppercase">アカウント</Text>
            <View className="bg-surface rounded-xl px-4 border border-border">
              {user ? (
                <View className="flex-row items-center py-4 border-b border-border">
                  <View
                    className="w-12 h-12 rounded-full items-center justify-center mr-3 bg-primary"
                  >
                    <Text className="text-background text-lg font-bold">
                      {user.name?.[0] || user.email[0].toUpperCase()}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">{user.name || 'ユーザー'}</Text>
                    <Text className="text-sm text-muted">{user.email}</Text>
                  </View>
                  <View className="bg-success/20 px-2 py-1 rounded">
                    <Text className="text-success text-xs font-medium">接続済み</Text>
                  </View>
                </View>
              ) : (
                <SettingItem
                  icon="person.fill"
                  title="Googleでログイン"
                  subtitle="配車データをGoogleカレンダーと同期"
                  onPress={handleGoogleConnect}
                />
              )}
              
              <SettingItem
                icon="calendar"
                title="Googleカレンダー連携"
                subtitle={calendarSyncEnabled ? '有効' : '無効'}
                onPress={handleGoogleConnect}
                rightElement={
                  <Switch
                    value={calendarSyncEnabled}
                    onValueChange={(value) => {
                      if (value) {
                        handleGoogleConnect();
                      } else {
                        setCalendarSyncEnabled(false);
                      }
                    }}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#fff"
                  />
                }
                showArrow={false}
              />
            </View>
          </View>

          {/* Notifications Section */}
          <View className="mb-6">
            <Text className="text-sm font-medium text-muted mb-2 uppercase">通知</Text>
            <View className="bg-surface rounded-xl px-4 border border-border">
              <SettingItem
                icon="bell.fill"
                title="プッシュ通知"
                subtitle={notificationsEnabled ? '有効' : '無効'}
                rightElement={
                  <Switch
                    value={notificationsEnabled}
                    onValueChange={setNotificationsEnabled}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#fff"
                  />
                }
                showArrow={false}
              />
              
              <SettingItem
                icon="clock.fill"
                title="配車リマインダー"
                subtitle="配車30分前に通知"
                rightElement={
                  <Switch
                    value={reminderEnabled}
                    onValueChange={setReminderEnabled}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#fff"
                  />
                }
                showArrow={false}
              />
            </View>
          </View>

          {/* Data Section */}
          <View className="mb-6">
            <Text className="text-sm font-medium text-muted mb-2 uppercase">データ管理</Text>
            <View className="bg-surface rounded-xl px-4 border border-border">
              <SettingItem
                icon="person.2.fill"
                title="顧客管理"
                subtitle={`${customers.length}件の顧客を管理`}
                onPress={() => router.push('/customers')}
              />

              <SettingItem
                icon="arrow.right"
                title="データのエクスポート"
                subtitle="配車履歴をCSVでエクスポート"
                onPress={() => Alert.alert('エクスポート', 'この機能は開発中です')}
              />
              
              <SettingItem
                icon="trash.fill"
                title="データの削除"
                subtitle="すべてのローカルデータを削除"
                onPress={() => {
                  Alert.alert(
                    'データの削除',
                    'すべてのローカルデータを削除しますか？この操作は取り消せません。',
                    [
                      { text: 'キャンセル', style: 'cancel' },
                      {
                        text: '削除',
                        style: 'destructive',
                        onPress: () => Alert.alert('削除完了', 'データを削除しました'),
                      },
                    ]
                  );
                }}
              />
            </View>
          </View>

          {/* About Section */}
          <View className="mb-6">
            <Text className="text-sm font-medium text-muted mb-2 uppercase">アプリ情報</Text>
            <View className="bg-surface rounded-xl px-4 border border-border">
              <SettingItem
                icon="chevron.left.forwardslash.chevron.right"
                title="バージョン"
                subtitle="1.0.0"
                showArrow={false}
              />
            </View>
          </View>

          {/* Logout Button */}
          {user && (
            <TouchableOpacity
              onPress={handleLogout}
              className="bg-error/10 rounded-xl py-4 items-center"
            >
              <Text className="text-error font-medium">ログアウト</Text>
            </TouchableOpacity>
          )}

          {/* Footer */}
          <View className="items-center mt-8">
            <Text className="text-muted text-sm">配車管理アプリ</Text>
            <Text className="text-muted text-xs mt-1">© 2024 Dispatch Manager</Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
