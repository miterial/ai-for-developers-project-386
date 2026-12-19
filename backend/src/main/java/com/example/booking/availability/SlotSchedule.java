package com.example.booking.availability;

import com.example.booking.config.OwnerProperties;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class SlotSchedule {

  public record SlotInterval(Instant startsAt, Instant endsAt) {}

  private final OwnerProperties ownerProperties;

  public SlotSchedule(OwnerProperties ownerProperties) {
    this.ownerProperties = ownerProperties;
  }

  public List<SlotInterval> slotsForDate(LocalDate date, int durationMinutes) {
    if (date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY) {
      return List.of();
    }

    ZoneId zone = ownerProperties.timeZone();
    LocalTime workingStart = ownerProperties.workingHours().start();
    LocalTime workingEnd = ownerProperties.workingHours().end();
    LocalDateTime dayEnd = date.atTime(workingEnd);
    List<SlotInterval> slots = new ArrayList<>();
    for (LocalDateTime start = date.atTime(workingStart);
        !start.plusMinutes(durationMinutes).isAfter(dayEnd);
        start = start.plusMinutes(durationMinutes)) {
      Instant startsAt = start.atZone(zone).toInstant();
      Instant endsAt = start.plusMinutes(durationMinutes).atZone(zone).toInstant();
      slots.add(new SlotInterval(startsAt, endsAt));
    }
    return slots;
  }
}
