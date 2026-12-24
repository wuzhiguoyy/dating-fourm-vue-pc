<template>
  <div class="select-field" :class="{open:open,disabled:disabled}">
    <button type="button" class="select-trigger" :aria-expanded="open" :disabled="disabled" @click="toggle">
      <span v-if="icon" class="select-icon">{{icon}}</span>
      <span class="select-value" :class="{placeholder:!selected}">{{selected ? selected.label : placeholder}}</span>
      <span class="select-chevron" :class="{rotated:open}">⌄</span>
    </button>
    <div v-if="open" class="select-menu" role="listbox">
      <button type="button" v-for="opt in options" :key="String(opt.value)" class="select-option" :class="{selected:isSelected(opt)}" role="option" :aria-selected="isSelected(opt)" @click="choose(opt)">{{opt.label}}</button>
      <div v-if="!options.length" class="select-empty">暂无可选项</div>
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
    disabled: { type: Boolean, default: false }
  },
  emits: ['update:modelValue', 'change'],
  data() { return { open: false }; },
  computed: {
    selected() { return this.options.find(opt => String(opt.value) === String(this.modelValue)) || null; }
  },
  mounted() { document.addEventListener('click', this.onDocumentClick); },
  beforeUnmount() { document.removeEventListener('click', this.onDocumentClick); },
  methods: {
    onDocumentClick(event) { if (this.open && !this.$el.contains(event.target)) this.open = false; },
    toggle() { if (!this.disabled) this.open = !this.open; },
    isSelected(opt) { return String(opt.value) === String(this.modelValue); },
    choose(opt) { this.$emit('update:modelValue', opt.value); this.$emit('change', opt.value); this.open = false; }
  }
};
</script>
