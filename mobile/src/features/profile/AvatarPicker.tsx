import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useUploadAvatar } from '@/api/hooks';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/Notice';
import { useTheme } from '@/theme/ThemeProvider';

const SIZE = 96;

interface AvatarPickerProps {
  name: string;
  url: string | null;
}

/** Tap to pick a square photo; it is uploaded and replaced by the signed URL the API returns. */
export function AvatarPicker({ name, url }: AvatarPickerProps) {
  const { colors } = useTheme();
  const upload = useUploadAvatar();

  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) return;

    const form = new FormData();
    // Expo's fetch only uploads Blob-like files: expo-file-system's File reads the picked image's bytes.
    form.append('file', new File(asset.uri));
    upload.mutate(form);
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change profile photo"
        disabled={upload.isPending}
        onPress={pick}
      >
        <Avatar name={name} url={url} size={SIZE} />
        {upload.isPending && (
          <View style={styles.overlay}>
            <ActivityIndicator color={colors.onAccent} />
          </View>
        )}
        <View style={[styles.camera, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
          <Icon name="camera" color={colors.onAccent} size={16} />
        </View>
      </Pressable>
      {upload.error && <Notice tone="danger" message={upload.error.message} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    borderRadius: SIZE / 2,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
