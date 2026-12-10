'use server'

import { revalidatePath } from 'next/cache'
import { getCourseAccess } from '@/lib/own-your-stack/access'
import { supabaseAdmin } from '@/lib/supabase'

export async function updateNotifications(formData: FormData): Promise<void> {
  const access = await getCourseAccess()
  if (!access.studentId) return

  const enabled = formData.get('notify_email') === 'on'

  const { error } = await supabaseAdmin()
    .from('course_students')
    .update({ notify_email: enabled })
    .eq('id', access.studentId)

  if (error) {
    console.error('[own-your-stack/settings] notifications update failed:', error.message)
    return
  }

  revalidatePath('/own-your-stack/settings')
}
