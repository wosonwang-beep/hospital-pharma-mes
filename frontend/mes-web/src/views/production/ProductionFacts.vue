<script setup lang="ts">
import IncomingFacts from '../quality/IncomingFacts.vue'
import {productionReferenceFields,productionFieldLabel,productionFactValue} from './productionPresentation'
defineProps<{value:Record<string,unknown>;hidePersonnelQualifications?:boolean;labelFormatter?:(key:string)=>string;valueFormatter?:(key:string,value:unknown)=>string|undefined}>()
</script>
<template><IncomingFacts :value="value" :hidden-fields="hidePersonnelQualifications?['qualifications']:undefined" :reference-fields="productionReferenceFields" :label-formatter="labelFormatter??productionFieldLabel" :value-formatter="valueFormatter??productionFactValue"/></template>
