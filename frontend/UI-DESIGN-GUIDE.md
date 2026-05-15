# SafeNet UI Design Guide

## Design Philosophy

The SafeNet interface follows a **professional, data-dense** design philosophy optimized for law enforcement workflows. The design prioritizes:

1. **Clarity over decoration** - Information hierarchy is paramount
2. **Reduced cognitive load** - Subtle colors prevent visual fatigue
3. **Efficient scanning** - Tables and lists are optimized for quick reading
4. **Professional appearance** - Enterprise-grade aesthetic suitable for government use

## Color Palette

### Primary Colors

```css
/* Light Mode */
--primary: oklch(0.45 0.12 240)        /* Professional blue */
--foreground: oklch(0.20 0.015 240)    /* Near-black text */
--background: oklch(0.98 0.002 240)    /* Off-white background */
--muted: oklch(0.96 0.005 240)         /* Subtle gray */

/* Dark Mode */
--primary: oklch(0.60 0.14 240)        /* Lighter blue for contrast */
--foreground: oklch(0.92 0.005 240)    /* Off-white text */
--background: oklch(0.16 0.010 240)    /* Dark blue-gray */
--muted: oklch(0.25 0.015 240)         /* Subtle dark gray */
```

### Status Colors (Semantic)

All status colors use **10% opacity backgrounds** with full-opacity text for subtle visual distinction:

```css
/* Success - Green */
--success: oklch(0.50 0.12 150)
Usage: bg-success/10 text-success border-success/30

/* Warning - Amber */
--warning: oklch(0.65 0.12 70)
Usage: bg-warning/10 text-warning border-warning/30

/* Destructive - Red */
--destructive: oklch(0.50 0.15 25)
Usage: bg-destructive/10 text-destructive border-destructive/30

/* Info - Blue */
--info: oklch(0.50 0.10 230)
Usage: bg-info/10 text-info border-info/30
```

### Chart Colors

Harmonized palette for data visualization:

```css
--chart-1: oklch(0.50 0.12 240)  /* Blue */
--chart-2: oklch(0.55 0.12 150)  /* Green */
--chart-3: oklch(0.65 0.12 70)   /* Amber */
--chart-4: oklch(0.50 0.15 25)   /* Red */
--chart-5: oklch(0.55 0.12 280)  /* Purple */
```

## Typography

### Font Stack
```css
font-family: 'Inter', system-ui, -apple-system, sans-serif;
```

### Type Scale

```css
/* Headings */
h1: text-2xl font-bold tracking-tight (24px)
h2: text-xl font-semibold (20px)
h3: text-lg font-semibold (18px)
h4: text-base font-semibold (16px)

/* Body */
body: text-sm (14px)
small: text-xs (12px)

/* Labels */
label: text-xs font-medium uppercase tracking-wider
```

### Font Features
```css
font-feature-settings: "cv02", "cv03", "cv04", "cv11";
```
Enables Inter's alternate characters for better readability.

## Component Patterns

### Tables

#### Structure
```tsx
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Column Name</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>Data</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

#### Styling Guidelines
- **Headers**: Sticky, uppercase, 12px height, subtle background
- **Cells**: 16px vertical padding for comfortable reading
- **Rows**: Subtle hover state (`hover:bg-muted/40`)
- **First/Last**: Extra horizontal padding (24px)

#### Best Practices
```tsx
// ✅ Good - Clear hierarchy
<TableHead className="text-xs font-semibold uppercase tracking-wider">
  Case Number
</TableHead>

// ❌ Avoid - Too much emphasis
<TableHead className="text-lg font-bold text-primary">
  Case Number
</TableHead>
```

### Cards

#### Structure
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
  <CardFooter>
    {/* Actions */}
  </CardFooter>
</Card>
```

#### Styling Guidelines
- **Border**: Subtle (`border-border/60`)
- **Radius**: Medium (`rounded-lg` = 8px)
- **Padding**: Consistent 20px (`p-5`)
- **Shadow**: Minimal (`shadow-sm`)

### Badges

#### Variants
```tsx
// Status badges - subtle backgrounds
<Badge variant="success">Active</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="destructive">Rejected</Badge>

// Outline badges - for secondary info
<Badge variant="outline">Medium Priority</Badge>
```

#### Best Practices
```tsx
// ✅ Good - Subtle, readable
<Badge className="bg-success/10 text-success">
  Completed
</Badge>

// ❌ Avoid - Too prominent
<Badge className="bg-success text-white shadow-lg">
  Completed
</Badge>
```

### Buttons

#### Hierarchy
```tsx
// Primary action
<Button>Create Case</Button>

// Secondary action
<Button variant="outline">Cancel</Button>

// Destructive action
<Button variant="destructive">Delete</Button>

// Subtle action
<Button variant="ghost">View Details</Button>
```

#### Sizing
```tsx
<Button size="sm">Small</Button>      // h-8, px-3
<Button size="default">Default</Button> // h-9, px-4
<Button size="lg">Large</Button>      // h-10, px-8
<Button size="icon">Icon</Button>     // h-9, w-9
```

## Layout Patterns

### Page Structure

```tsx
<div className="space-y-6">
  {/* Header */}
  <div className="flex items-center justify-between">
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Page Title</h1>
      <p className="text-sm text-muted-foreground mt-1">Description</p>
    </div>
    <Button>Primary Action</Button>
  </div>

  {/* Filters */}
  <Card>
    <CardContent className="pt-6">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        Filters
      </span>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Filter inputs */}
      </div>
    </CardContent>
  </Card>

  {/* Content */}
  <Card>
    <CardContent className="p-0">
      <Table>
        {/* Table content */}
      </Table>
    </CardContent>
  </Card>

  {/* Pagination */}
  <div className="flex items-center justify-between">
    {/* Pagination controls */}
  </div>
</div>
```

### Spacing Scale

```css
space-y-2: 8px   /* Tight grouping */
space-y-3: 12px  /* Related items */
space-y-4: 16px  /* Section spacing */
space-y-6: 24px  /* Page sections */
space-y-8: 32px  /* Major sections */
```

## Interaction States

### Hover States

```css
/* Tables */
hover:bg-muted/40

/* Buttons */
hover:bg-primary/90

/* Cards (when clickable) */
hover:shadow-md hover:border-primary/20

/* Links */
hover:underline
```

### Focus States

```css
/* All interactive elements */
focus-visible:outline-none
focus-visible:ring-2
focus-visible:ring-ring
focus-visible:ring-offset-2
```

### Active States

```css
/* Selected rows */
data-[state=selected]:bg-muted/60

/* Active navigation */
bg-primary/10 text-primary border-primary/20
```

## Accessibility

### Contrast Ratios

All text meets WCAG AA standards:
- Normal text: 4.5:1 minimum
- Large text (18px+): 3:1 minimum
- UI components: 3:1 minimum

### Focus Indicators

All interactive elements have visible focus indicators:
```css
focus-visible:ring-2 focus-visible:ring-ring
```

### Semantic HTML

- Use proper heading hierarchy (h1 → h2 → h3)
- Use `<table>` for tabular data
- Use `<button>` for actions
- Use `<a>` for navigation

## Responsive Design

### Breakpoints

```css
sm: 640px   /* Small tablets */
md: 768px   /* Tablets */
lg: 1024px  /* Laptops */
xl: 1280px  /* Desktops */
2xl: 1536px /* Large screens */
```

### Mobile-First Approach

```tsx
// ✅ Good - Mobile first
<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

// ❌ Avoid - Desktop first
<div className="grid grid-cols-4 lg:grid-cols-2 sm:grid-cols-1">
```

### Table Responsiveness

```tsx
<div className="overflow-x-auto">
  <Table>
    {/* Table content */}
  </Table>
</div>
```

## Animation Guidelines

### Transitions

```css
/* Standard transition */
transition-colors duration-150

/* Smooth transition */
transition-all duration-200

/* Spring animation (Framer Motion) */
transition={{ type: "spring", stiffness: 300, damping: 24 }}
```

### Motion Preferences

Respect user's motion preferences:
```tsx
const reduceMotion = useReducedMotion()

{!reduceMotion && (
  <motion.div animate={{ ... }} />
)}
```

## Dark Mode

### Implementation

All colors automatically adapt to dark mode through CSS variables. No component-level changes needed.

### Testing

Always test both themes:
```tsx
// Toggle theme
<ThemeToggle />
```

### Contrast Adjustments

Dark mode uses slightly higher contrast for better readability:
- Lighter text colors
- Darker backgrounds
- More prominent borders

## Common Patterns

### Empty States

```tsx
<div className="flex flex-col items-center justify-center py-16 text-center">
  <div className="rounded-full bg-muted p-4">
    <Icon className="h-8 w-8 text-muted-foreground" />
  </div>
  <h3 className="mt-4 text-lg font-semibold">No items found</h3>
  <p className="mt-1 text-sm text-muted-foreground">
    Description of empty state
  </p>
  <Button className="mt-4">Create New</Button>
</div>
```

### Loading States

```tsx
<div className="space-y-4">
  {Array.from({ length: 5 }).map((_, i) => (
    <Skeleton key={i} className="h-12 w-full" />
  ))}
</div>
```

### Error States

```tsx
<Alert variant="destructive">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Error</AlertTitle>
  <AlertDescription>
    Error message here
  </AlertDescription>
</Alert>
```

## Performance

### Optimization Tips

1. **Use CSS variables** for theme colors (instant switching)
2. **Lazy load** heavy components
3. **Virtualize** long lists (react-window)
4. **Debounce** search inputs
5. **Optimize images** (WebP, lazy loading)

### Bundle Size

Keep component library lean:
- Tree-shakeable exports
- Minimal dependencies
- Code splitting for routes

## Maintenance

### Adding New Colors

1. Define in `:root` and `.dark`
2. Add to `@theme inline` section
3. Document in this guide
4. Update utility functions if needed

### Updating Components

1. Test in both light and dark modes
2. Verify accessibility (contrast, focus)
3. Check responsive behavior
4. Update documentation

### Version Control

Track design system changes:
```
feat(ui): reduce color saturation for professional look
fix(table): improve header sticky positioning
docs(ui): update design guide with new patterns
```

## Resources

### Tools
- [OKLCH Color Picker](https://oklch.com/)
- [Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

### Inspiration
- [Shadcn UI](https://ui.shadcn.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Tailwind UI](https://tailwindui.com/)

---

**Last Updated**: 2026-05-01
**Version**: 2.0
**Maintainer**: SafeNet Development Team
