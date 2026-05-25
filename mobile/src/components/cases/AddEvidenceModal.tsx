import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { evidenceAPI } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/getApiErrorMessage';
import { Colors } from '../../constants/colors';

const EVIDENCE_TYPES = ['physical', 'digital', 'document', 'photo', 'video'] as const;

interface Props {
  visible: boolean;
  caseId: string;
  caseNumber: string;
  onClose: () => void;
  onUploaded: () => void;
}

type PickedImage = { uri: string; name: string; type: string };

export default function AddEvidenceModal({
  visible,
  caseId,
  caseNumber,
  onClose,
  onUploaded,
}: Props) {
  const [type, setType] = useState<string>('physical');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<PickedImage[]>([]);
  const [uploading, setUploading] = useState(false);

  async function pickImages() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to attach evidence images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets) {
      const picked = result.assets.map((a, i) => ({
        uri: a.uri,
        name: a.fileName ?? `evidence-${i}.jpg`,
        type: a.mimeType ?? 'image/jpeg',
      }));
      setImages((prev) => [...prev, ...picked]);
    }
  }

  async function handleUpload() {
    if (!description.trim()) {
      Alert.alert('Required', 'Enter a description for the evidence.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('caseId', caseId);
      formData.append('type', type);
      formData.append('description', description.trim());
      images.forEach((img) => {
        formData.append('files', {
          uri: img.uri,
          name: img.name,
          type: img.type,
        } as unknown as Blob);
      });
      await evidenceAPI.create(formData);
      setDescription('');
      setImages([]);
      setType('physical');
      onUploaded();
      onClose();
      Alert.alert('Success', 'Evidence uploaded to the case.');
    } catch (err) {
      Alert.alert('Upload failed', getApiErrorMessage(err, 'Could not upload evidence.'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Upload Evidence</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={28} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <Text style={styles.sub}>Case {caseNumber}</Text>

        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.typeRow}>
            {EVIDENCE_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typeChip, type === t && styles.typeChipActive]}
                onPress={() => setType(t)}
              >
                <Text style={[styles.typeText, type === t && styles.typeTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={styles.descInput}
            placeholder="Describe the evidence..."
            placeholderTextColor={Colors.textLight}
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
          />

          <TouchableOpacity style={styles.pickBtn} onPress={pickImages}>
            <Ionicons name="images-outline" size={22} color={Colors.accent} />
            <Text style={styles.pickText}>Add photos ({images.length})</Text>
          </TouchableOpacity>

          {images.map((img, i) => (
            <View key={img.uri} style={styles.fileRow}>
              <Text style={styles.fileName} numberOfLines={1}>{img.name}</Text>
              <TouchableOpacity onPress={() => setImages((p) => p.filter((_, j) => j !== i))}>
                <Ionicons name="trash-outline" size={18} color={Colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={[styles.uploadBtn, uploading && styles.uploadBtnDisabled]}
          onPress={handleUpload}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.uploadBtnText}>Upload Evidence</Text>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: Colors.text },
  sub: { fontSize: 13, color: Colors.textSecondary, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginTop: 12, marginBottom: 6 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  typeText: { fontSize: 12, color: Colors.textSecondary, textTransform: 'capitalize' },
  typeTextActive: { color: '#fff', fontWeight: '600' },
  descInput: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    minHeight: 100,
    fontSize: 14,
    color: Colors.text,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
  },
  pickText: { color: Colors.accent, fontWeight: '600' },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  fileName: { flex: 1, fontSize: 13, color: Colors.textSecondary },
  uploadBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
