<script setup lang="ts">
import type { PublicBubble, PublicFeaturedReply } from '#shared/types'
import { bubbleSlotStyle, createBubbleSlots, type BubbleSlot } from '~/utils/bubbles'
import FeaturedBubble from './FeaturedBubble.vue'

const props = defineProps<{
  bubbles: PublicBubble[]
  featuredReplies: PublicFeaturedReply[]
  animated: boolean
  displayInitials: boolean
  seed: number
}>()

interface DisplayBubble {
  bubble: PublicBubble
  slot: BubbleSlot
  index: number
  reply: PublicFeaturedReply | null
}

const items = computed<DisplayBubble[]>(() => {
  const repliesById = new Map(props.featuredReplies.map(reply => [reply.id, reply]))
  const slots = createBubbleSlots(props.bubbles, props.seed)

  return props.bubbles.map((bubble, index) => ({
    bubble,
    slot: slots[index]!,
    index,
    reply: bubble.featured && bubble.featureId ? repliesById.get(bubble.featureId) ?? null : null,
  }))
})
</script>

<template>
  <div class="bubble-field" role="group" aria-label="Initials of some of the people who received a note">
    <template v-for="item in items" :key="item.bubble.id">
      <FeaturedBubble
        v-if="item.reply"
        :bubble="item.bubble"
        :placement="item.slot"
        :reply="item.reply"
        :index="item.index"
        :animated="animated"
        :display-initials="displayInitials"
      />

      <div
        v-else
        class="bubble-slot"
        :class="{ 'is-animated': animated, 'is-static': !animated }"
        :style="bubbleSlotStyle(item.slot, item.index)"
        aria-hidden="true"
      >
        <div class="bubble-drift">
          <div class="bubble-orb" :class="`bubble-orb--tone-${item.slot.tone}`">
            <span class="bubble-initials">{{ item.bubble.initials }}</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
