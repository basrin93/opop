<template>
  <div>
    <div v-if="item._skeleton" :class="skeletonClass" />

    <template v-else>
      <component
          v-if="rendererComponent"
          :is="rendererComponent"
          v-bind="rendererProps"
      />
      <span v-else v-html="rendererContent" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, Component } from 'vue';
import TagsCell from '@/components/ui/Tags.vue';
import ResponsibleCell from '@/components/ui/ResponsibleCell.vue';
import TruncatedTextTooltip from '@/components/ui/TruncatedTextTooltip.vue';
import StatusBadge from '@/Domains/Stock/Components/StatusBadge.vue';
import ClassifiedAdsCell from '@/Domains/Stock/Components/DataTable/components/ClassifiedAdsCell.vue';
import { highlightText } from '@/utils/highlight';
import { CLASSIFIED_ADS_PLATFORMS } from '@/Domains/Stock/Components/DataTable/constants/DataTableFields';

interface FieldHandler {
  component: Component;
  props: (item: any) => Record<string, any>;
  skeletonClass: string;
}

interface Props {
  item: any;
  fieldPath: string;
  search?: string;
  index?: number;
}

const props = withDefaults(defineProps<Props>(), {
  search: '',
  index: 0,
});

const pathCache = new Map<string, string[]>();

function getPathParts(path: string): string[] {
  if (!pathCache.has(path)) {
    pathCache.set(path, path.split('.'));
  }
  return pathCache.get(path)!;
}

function safeGetNestedValue(obj: any, path: string): any {
  if (!path || !obj) return null;

  const parts = getPathParts(path);
  let result = obj;

  for (let i = 0; i < parts.length; i++) {
    result = result[parts[i]];
    if (result === undefined || result === null) return null;
  }

  return result;
}

const HIGHLIGHTED_FIELDS = new Set([
  'vin',
  'lot_number',
  'state_number',
  'leasing_contract.leasing_contract_number',
]);

const FIELD_HANDLERS: Record<string, FieldHandler> = {
  'status.name': {
    component: StatusBadge,
    props: item => ({ label: item.status?.name || '' }),
    skeletonClass: 'skeleton-badge',
  },
  tags: {
    component: TagsCell,
    props: item => ({ tags: item.tags }),
    skeletonClass: 'skeleton-tags',
  },
  'responsible.employee_display': {
    component: ResponsibleCell,
    props: item => ({ responsibleData: item.responsible }),
    skeletonClass: 'skeleton-text-medium',
  },
  comment: {
    component: TruncatedTextTooltip,
    props: item => ({ text: item.comment || '', maxLength: 50, maxWidth: '300px' }),
    skeletonClass: 'skeleton-text-long',
  },
  'sale.source_comment': {
    component: TruncatedTextTooltip,
    props: item => ({ text: item.sale?.source_comment || '', maxLength: 50, maxWidth: '300px' }),
    skeletonClass: 'skeleton-text-long',
  },
  'parking.address': {
    component: TruncatedTextTooltip,
    props: item => ({ text: item.parking?.address || '', maxLength: 40, maxWidth: '300px' }),
    skeletonClass: 'skeleton-text-long',
  },
};

CLASSIFIED_ADS_PLATFORMS.forEach(platform => {
  FIELD_HANDLERS[platform.value] = {
    component: ClassifiedAdsCell,
    props: item => {
      const adData = safeGetNestedValue(item, platform.value);
      return {
        classifiedAd: adData || null,
        platform: platform.key,
      };
    },
    skeletonClass: 'skeleton-text-short',
  };
});

const SKELETON_CLASS_MAP: Record<string, string> = {
  index: 'skeleton-index',
  vin: 'skeleton-text-long',
  lot_number: 'skeleton-text-short',
  state_number: 'skeleton-text-medium',
  'leasing_contract.leasing_contract_number': 'skeleton-text-long',
};

const handler = computed(() => FIELD_HANDLERS[props.fieldPath]);

const rendererComponent = computed(() => handler.value?.component);

const rendererProps = computed(() => {
  return handler.value ? handler.value.props(props.item) : undefined;
});

const rendererContent = computed(() => {
  if (handler.value) return undefined;

  if (props.fieldPath === 'index') {
    return String(props.index);
  }

  const textValue = safeGetNestedValue(props.item, props.fieldPath);
  const displayValue = textValue === null ? '-' : String(textValue);

  return HIGHLIGHTED_FIELDS.has(props.fieldPath) && props.search
      ? highlightText(displayValue, { searchValue: props.search })
      : displayValue;
});

const skeletonClass = computed(() => {
  return handler.value?.skeletonClass ||
      SKELETON_CLASS_MAP[props.fieldPath] ||
      'skeleton-text-medium';
});
</script>