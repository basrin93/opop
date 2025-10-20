<template>
  <div class="assessment-report-section">
    <h3 class="text-h5 font-weight-medium mb-4">Заключение об оценке</h3>

    <div v-if="isLoading" class="text-center pa-6">
      <v-progress-circular indeterminate color="primary"></v-progress-circular>
      <div class="mt-2">Загрузка документов...</div>
    </div>

    <v-card v-else-if="!hasDocuments" outlined class="pa-6 text-center">
      <v-icon size="36" color="grey lighten-1">mdi-file-document-outline</v-icon>
      <div class="grey--text">На данный момент нет заключения об оценке</div>
    </v-card>

    <v-card v-else outlined>
      <v-list class="document-list">
        <v-list-item
          v-for="doc in documents"
          :key="doc.uid"
          class="document-item"
        >
          <v-list-item-content>
            <v-list-item-title class="font-weight-medium">
              {{ doc.title }}
            </v-list-item-title>
            <v-list-item-subtitle>
              {{ formatter.formatDate(doc.created_at, false) }}
            </v-list-item-subtitle>
          </v-list-item-content>

          <v-list-item-action>
            <div class="d-flex action-buttons">
              <v-btn
                icon
                small
                @click="previewDocument(doc)"
                title="Просмотр"
              >
                <v-icon small>mdi-eye</v-icon>
              </v-btn>
              <v-btn
                icon
                small
                @click="downloadDocument(doc)"
                title="Скачать"
              >
                <v-icon small>mdi-download</v-icon>
              </v-btn>
            </div>
          </v-list-item-action>
        </v-list-item>
      </v-list>
    </v-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import DocumentsService from '@/Domains/StockDetails/API/Documents/DocumentsService';
import { formatter } from '@/utils/FormatterService';

const props = defineProps({
  assessmentReportUid: {
    type: [String, null],
    default: null,
  },
  latestAssessmentUid: {
    type: String,
    required: true,
  },
});

const isLoading = ref(false);
const documents = ref([]);

const hasDocuments = computed(() => {
  return documents.value.length > 0;
});

const loadDocuments = async () => {
  if (!props.assessmentReportUid || !props.latestAssessmentUid) {
    documents.value = [];
    return;
  }

  isLoading.value = true;

  try {
    const docs = await DocumentsService.fetchAssessmentReportDocuments(props.latestAssessmentUid);

    if (docs.length === 0) {
      documents.value = [];
      return;
    }

    const sortedDocs = docs.sort((a, b) => {
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    })

    documents.value = [sortedDocs[0]];
  } catch (error) {
    documents.value = [];
  } finally {
    isLoading.value = false;
  }
};

const previewDocument = (doc) => {
  if (!doc?.uid) return;
  DocumentsService.openDocumentPreview(doc.uid);
};

const downloadDocument = (doc) => {
  if (!doc?.uid) return;
  DocumentsService.downloadFile(
    doc.uid,
    doc.file_name || doc.title || 'Заключение_об_оценке.pdf'
  );
};

watch(
  [() => props.assessmentReportUid, () => props.latestAssessmentUid],
  () => {
    loadDocuments();
  },
  { immediate: false }
);

onMounted(() => {
  loadDocuments();
});
</script>

<style lang="sass" scoped>
.assessment-report-section
  margin-top: 24px

.document-list
  padding: 0

.document-item
  transition: background-color 0.2s ease
  
  &:hover
    background-color: rgba(0, 0, 0, 0.05)

.action-buttons
  gap: 8px
</style>