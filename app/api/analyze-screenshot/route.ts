import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { supabaseAdmin } from '@/lib/supabase'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: Request) {
  const formData = await request.formData()
  const file = formData.get('image') as File

  if (!file) {
    return NextResponse.json({ error: 'No image provided' }, { status: 400 })
  }

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)
  const base64 = buffer.toString('base64')
  const mediaType = (file.type || 'image/jpeg') as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

  try {
    // 1. Analyze with Claude Vision
    const response = await anthropic.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 400,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: base64 },
          },
          {
            type: 'text',
            text: `This is a screenshot she took of something she wants. 
Identify the product(s). Give the product name (bold), brand if visible, 
why it suits her lifestyle (Korean-American it girl, pilates, skincare, fashion, beauty, foodie), 
and where to buy it. 3-4 sentences max. Use **bold** for product names.

Also respond with a JSON line at the end on its own line:
PRODUCT_JSON: {"name": "exact product name", "brand": "brand or null"}`
          }
        ]
      }]
    })

    const fullText = response.content.map(b => b.type === 'text' ? b.text : '').join('')

    // Extract JSON from response
    const jsonMatch = fullText.match(/PRODUCT_JSON:\s*({.*})/)
    let productName = file.name.replace(/\.[^.]+$/, '')
    try {
      if (jsonMatch) {
        const json = JSON.parse(jsonMatch[1])
        productName = json.name || productName
      }
    } catch {}

    const displayText = fullText.replace(/PRODUCT_JSON:.*$/m, '').trim()

    // 2. Upload image to Supabase Storage
    const admin = supabaseAdmin()
    const fileName = `${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, '_')}`

    const { data: uploadData, error: uploadError } = await admin.storage
      .from('screenshots')
      .upload(fileName, buffer, {
        contentType: mediaType,
        upsert: false,
      })

    let imageUrl: string | null = null
    if (!uploadError && uploadData) {
      const { data: urlData } = admin.storage.from('screenshots').getPublicUrl(fileName)
      imageUrl = urlData.publicUrl
    }

    // 3. Save wishlist item to DB
    const { data: wishlistItem } = await admin
      .from('wishlist_items')
      .insert({
        name: productName,
        notes: displayText.replace(/<[^>]+>/g, '').slice(0, 200),
        image_url: imageUrl,
        detected_by_ai: true,
      })
      .select()
      .single()

    return NextResponse.json({
      text: displayText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'),
      productName,
      imageUrl,
      wishlistItem,
    })
  } catch (error) {
    console.error('Screenshot analysis error:', error)
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 })
  }
}
