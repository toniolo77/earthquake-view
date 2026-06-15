import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Search } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import type { EarthquakeQuery } from '../api/types'
import {
  earthquakeQuerySchema,
  isLikelyHugeQuery,
  MAX_MAGNITUDE,
  MIN_MAGNITUDE,
  todayISO,
  type EarthquakeQueryInput,
} from '../lib/validation'

interface FilterFormProps {
  defaultValues: EarthquakeQuery
  onSubmit: (query: EarthquakeQuery) => void
  pending?: boolean
}

export function FilterForm({ defaultValues, onSubmit, pending }: FilterFormProps) {
  const form = useForm<EarthquakeQueryInput, unknown, EarthquakeQuery>({
    resolver: zodResolver(earthquakeQuerySchema),
    defaultValues: {
      starttime: defaultValues.starttime,
      endtime: defaultValues.endtime,
      minmagnitude: defaultValues.minmagnitude,
    },
    mode: 'onTouched',
  })

  const today = todayISO()
  const values = form.watch()
  const showHugeWarning =
    !form.formState.errors.starttime &&
    !form.formState.errors.endtime &&
    isLikelyHugeQuery({
      starttime: values.starttime,
      endtime: values.endtime,
      minmagnitude: Number(values.minmagnitude),
    })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) => onSubmit(data))}
        className="space-y-4"
        noValidate
      >
        <FormField
          control={form.control}
          name="starttime"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Start date</FormLabel>
              <FormControl>
                <Input type="date" max={today} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="endtime"
          render={({ field }) => (
            <FormItem>
              <FormLabel>End date</FormLabel>
              <FormControl>
                <Input type="date" max={today} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="minmagnitude"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Minimum magnitude</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={MIN_MAGNITUDE}
                  max={MAX_MAGNITUDE}
                  step={0.1}
                  {...field}
                  value={field.value as string | number}
                />
              </FormControl>
              <FormDescription>
                Between {MIN_MAGNITUDE} and {MAX_MAGNITUDE}.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {showHugeWarning && (
          <p className="rounded-md bg-accent/60 px-3 py-2 text-xs text-accent-foreground">
            Wide ranges at low magnitudes return very large result sets and may be
            capped at 10,000 events. Consider a higher magnitude or shorter range.
          </p>
        )}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Search className="size-4" aria-hidden />
          )}
          {pending ? 'Searching…' : 'Search earthquakes'}
        </Button>
      </form>
    </Form>
  )
}
