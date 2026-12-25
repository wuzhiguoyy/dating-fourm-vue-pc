<template>
  <div class="select-field" :class="{open:open,disabled:disabled}">
    <button type="button" class="select-trigger" :aria-expanded="open" :disabled="disabled" @click="toggle">
      <span v-if="icon" class="select-icon">{{icon}}</span>
      <span class="select-value" :class="{placeholder:!selected}">{{selected ? selected.label : placeholder}}</span>
      <span class="select-chevron" :class="{rotated:open}">⌄</span>
    </button>
    <div v-if="open" class="select-menu" role="listbox">
      <input v-if="searchable" v-model="keyword" class="select-search" type="search" :placeholder="searchPlaceholder" :aria-label="searchPlaceholder" @input="onSearch" @keydown.enter.prevent>
      <div v-if="loading" class="select-status">搜索中…</div>
      <button type="button" v-for="opt in filteredOptions" :key="String(opt.value)" class="select-option" :class="{selected:isSelected(opt)}" role="option" :aria-selected="isSelected(opt)" @click="choose(opt)">{{opt.label}}</button>
      <div v-if="!loading && !filteredOptions.length" class="select-empty">{{emptyText}}</div>
      <button v-if="hasMore && !loading" type="button" class="select-more" @click="$emit('load-more')">加载更多</button>
    </div>
  </div>
</template>
<script>
export default {
  props: {
    modelValue: { type: [String, Number, null], default: '' },
    options: { type: Array, default: () => [] },
    placeholder: { type: String, default: '请选择' },
    icon: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    searchable: { type: Boolean, default: false },
    searchPlaceholder: { type: String, default: '输入关键词搜索' },
    selectedLabel: { type: String, default: '' },
    loading: { type: Boolean, default: false },
    hasMore: { type: Boolean, default: false },
    emptyText: { type: String, default: '暂无可选项' }
  },
  emits: ['update:modelValue', 'change', 'search', 'load-more'],
  data() { return { open: false, keyword: '' }; },
  computed: {
    selected() {
      const found = this.options.find(opt => String(opt.value) === String(this.modelValue));
      if (found) return found;
      return this.selectedLabel ? { value: this.modelValue, label: this.selectedLabel } : null;
    },
    filteredOptions() {
      if (!this.searchable) return this.options;
      const query = this.keyword.trim().toLowerCase();
      if (!query) return this.options;
      return this.options.filter(opt => String(opt.label || '').toLowerCase().includes(query));
    }
  },
  mounted() { document.addEventListener('click', this.onDocumentClick); },
  beforeUnmount() { document.removeEventListener('click', this.onDocumentClick); },
  methods: {
    onDocumentClick(event) { if (this.open && !this.$el.contains(event.target)) this.open = false; },
    toggle() { if (!this.disabled) this.open = !this.open; },
    isSelected(opt) { return String(opt.value) === String(this.modelValue); },
    onSearch() { this.$emit('search', this.keyword.trim()); },
    choose(opt) {
      this.$emit('update:modelValue', opt.value);
      this.$emit('change', opt.value, opt);
      this.open = false;
    }
  }
};
</script>
