import { ref, computed, onMounted, onUnmounted, Ref, ComputedRef } from 'vue';

interface VirtualScrollOptions {
    items: ComputedRef<any[]>;
    itemHeight: number;
    bufferSize?: number;
    containerRef: Ref<HTMLElement | null>;
}

export function useVirtualScroll({
                                     items,
                                     itemHeight,
                                     bufferSize = 5,
                                     containerRef,
                                 }: VirtualScrollOptions) {
    const scrollTop = ref(0);
    const containerHeight = ref(0);

    const visibleRange = computed(() => {
        const start = Math.floor(scrollTop.value / itemHeight);
        const visibleCount = Math.ceil(containerHeight.value / itemHeight);
        const end = start + visibleCount;

        return {
            start: Math.max(0, start - bufferSize),
            end: Math.min(items.value.length, end + bufferSize),
        };
    });

    const visibleItems = computed(() => {
        const { start, end } = visibleRange.value;
        return items.value.slice(start, end).map((item, index) => ({
            ...item,
            _virtualIndex: start + index,
        }));
    });

    const spacerTop = computed(() => {
        return visibleRange.value.start * itemHeight;
    });

    const spacerBottom = computed(() => {
        const end = visibleRange.value.end;
        const remaining = items.value.length - end;
        return remaining * itemHeight;
    });

    const totalHeight = computed(() => {
        return items.value.length * itemHeight;
    });

    const handleScroll = (event: Event) => {
        const target = event.target as HTMLElement;
        scrollTop.value = target.scrollTop;
    };

    const updateContainerHeight = () => {
        if (containerRef.value) {
            const wrapper = containerRef.value.querySelector('.v-data-table__wrapper');
            if (wrapper) {
                containerHeight.value = wrapper.clientHeight;
            }
        }
    };

    onMounted(() => {
        updateContainerHeight();
        const wrapper = containerRef.value?.querySelector('.v-data-table__wrapper');
        if (wrapper) {
            wrapper.addEventListener('scroll', handleScroll, { passive: true });
        }

        window.addEventListener('resize', updateContainerHeight, { passive: true });
    });

    onUnmounted(() => {
        const wrapper = containerRef.value?.querySelector('.v-data-table__wrapper');
        if (wrapper) {
            wrapper.removeEventListener('scroll', handleScroll);
        }
        window.removeEventListener('resize', updateContainerHeight);
    });

    return {
        visibleItems,
        spacerTop,
        spacerBottom,
        totalHeight,
        visibleRange,
    };
}