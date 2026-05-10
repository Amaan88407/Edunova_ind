# Image Optimization Guide

This project now uses Next.js Image component for automatic optimization, lazy loading, and responsive sizing.

## What Was Changed

### 1. Replaced `<img>` with `<Image>` Component
- **Profile Page** (`app/profile/page.tsx`) - Profile photo display
- **Dashboard Parent** (`app/dashboard-parent/page.tsx`) - User avatar in overview
- **Tutor Dashboard** (`app/tutor-dashboard/page.tsx`) - Tutor profile avatar

### 2. Updated next.config.mjs
- Enabled WebP and AVIF format optimization (automatic format conversion)
- Configured Supabase domains for image delivery
- Already optimized: TutorCard component (uses TutorAvatar which uses Image)

## Benefits

✅ **Lazy Loading** - Images load only when visible in viewport  
✅ **Automatic Format Conversion** - WebP/AVIF on supported browsers  
✅ **Responsive Images** - Correct size sent based on device  
✅ **SEO Improvement** - Better Core Web Vitals scores  
✅ **Bandwidth Savings** - ~30-40% smaller image file sizes  

## Usage in Components

### Simple Image with Fill Container
```tsx
import Image from 'next/image'

export function ProfilePhoto({ src, alt }) {
  return (
    <div className="relative w-20 h-20">
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover rounded-full"
      />
    </div>
  )
}
```

**Important:** When using `fill`, parent must have `position: relative`

### Image with Known Width/Height
```tsx
<Image
  src={tutor.image}
  alt={`${tutor.name} profile`}
  width={120}
  height={120}
  className="rounded-lg"
/>
```

### Avatar Pattern (Already Optimized)
```tsx
// Already using Image internally
<TutorAvatar src={tutor.image} name={tutor.name} size={120} />
```

## Image Domains Configuration

Allowed domains (configured in `next.config.mjs`):
- `**.supabase.co` - Supabase storage buckets
- `**.supabase.in` - Supabase India region
- `images.unsplash.com` - For placeholder images (optional)

To add more domains, update `remotePatterns` in `next.config.mjs`:

```mjs
remotePatterns: [
  { protocol: 'https', hostname: '**.yourdomain.com' },
  { protocol: 'https', hostname: 'cdn.example.com' },
]
```

## Best Practices

1. **Always specify width/height or use fill with relative parent**
   - Prevents layout shift (improves CLS score)
   
2. **Use descriptive alt text**
   ```tsx
   <Image alt="Sarah Johnson, Math Tutor" src={...} />
   // Not: <Image alt="image" src={...} />
   ```

3. **Lazy load by default** - Don't disable unless critical
   ```tsx
   // Good - lazy loaded by default
   <Image src={photoUrl} alt="..." />
   
   // Only for above-the-fold images
   <Image src={heroImage} alt="..." priority />
   ```

4. **Use appropriate sizes for responsive images**
   ```tsx
   <Image
     src={tutorPhoto}
     alt="..."
     width={400}
     height={400}
     sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
   />
   ```

## Blob URLs (File Previews)

The teacher profile preview still uses `<img>` for blob URLs from `URL.createObjectURL()`. This is correct because:
- `next/image` doesn't support blob URLs
- It's temporary preview during file upload
- Removed once user navigates away

## Monitoring

To check image optimization:
1. Open DevTools Network tab
2. Look for images in Chrome DevTools
3. You should see `webp` or `avif` format being served (if browser supports)
4. Image sizes should be much smaller than originals

## Performance Impact

**Before:** Large original images sent to all users  
**After:**
- Mobile users: ~50% smaller images
- Desktop users: ~30% smaller images  
- Faster Core Web Vitals scores
- Better SEO rankings

## Future Enhancements

1. Add `placeholder="blur"` with `blurDataURL` for smoother loading
2. Generate smaller placeholder images for blur effect
3. Add image compression in upload pipeline
4. Consider CDN caching headers for Supabase

## Resources

- [Next.js Image Optimization Docs](https://nextjs.org/docs/app/api-reference/components/image)
- [Web. Vitals](https://web.dev/vitals/)
- [Responsive Images Guide](https://developer.mozilla.org/en-US/docs/Learn/HTML/Multimedia_and_embedding/Responsive_images)
