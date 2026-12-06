import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { CATEGORIES } from "@/lib/tools-data";

export function CategoryPicker({ value, onChange }: { value?: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} aria-label="Category" className="h-10 justify-between min-w-0 w-full sm:w-48">
          <span className="truncate">{value || "All categories"}</span><ChevronsUpDown />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-64" align="start">
        <Command>
          <CommandInput placeholder="Find a category…" aria-label="Find a category" />
          <CommandList>
            <CommandEmpty>No category found.</CommandEmpty>
            {["All categories", ...CATEGORIES].map((category) => (
              <CommandItem key={category} value={category} onSelect={() => {
                onChange(category === "All categories" ? "" : category);
                setOpen(false);
              }} className="min-h-10">
                <span className="flex-1">{category}</span>
                {(value === category || (!value && category === "All categories")) && <Check />}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}