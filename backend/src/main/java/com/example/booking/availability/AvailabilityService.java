package com.example.booking.availability;

import com.example.booking.config.OwnerProperties;
import com.example.booking.meetingtype.MeetingType;
import com.example.booking.meetingtype.MeetingTypeService;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class AvailabilityService {

  private static final int WINDOW_DAYS = 14;

  private final MeetingTypeService meetingTypeService;
  private final OwnerProperties ownerProperties;
  private final Clock clock;

  public AvailabilityService(
      MeetingTypeService meetingTypeService, OwnerProperties ownerProperties, Clock clock) {
    this.meetingTypeService = meetingTypeService;
    this.ownerProperties = ownerProperties;
    this.clock = clock;
  }

  public AvailabilityResponse availability(long meetingTypeId) {
    MeetingType meetingType = meetingTypeService.get(meetingTypeId);
    Instant now = clock.instant();
    ZoneId zone = ownerProperties.timeZone();
    LocalTime workingStart = ownerProperties.workingHours().start();
    LocalTime workingEnd = ownerProperties.workingHours().end();
    LocalDate today = now.atZone(zone).toLocalDate();

    List<AvailabilityDayResponse> days = new ArrayList<>(WINDOW_DAYS);
    for (int offset = 1; offset <= WINDOW_DAYS; offset++) {
      LocalDate date = today.plusDays(offset);
      List<SlotResponse> slots =
          generateSlots(date, meetingType.durationMinutes(), workingStart, workingEnd, zone, now);
      days.add(new AvailabilityDayResponse(date.toString(), slots));
    }
    return new AvailabilityResponse(zone.getId(), days);
  }

  private List<SlotResponse> generateSlots(
      LocalDate date,
      int durationMinutes,
      LocalTime workingStart,
      LocalTime workingEnd,
      ZoneId zone,
      Instant now) {
    DayOfWeek dayOfWeek = date.getDayOfWeek();
    if (dayOfWeek == DayOfWeek.SATURDAY || dayOfWeek == DayOfWeek.SUNDAY) {
      return List.of();
    }

    LocalDateTime dayEnd = date.atTime(workingEnd);
    List<SlotResponse> slots = new ArrayList<>();
    for (LocalDateTime start = date.atTime(workingStart);
        !start.plusMinutes(durationMinutes).isAfter(dayEnd);
        start = start.plusMinutes(durationMinutes)) {
      Instant startsAt = start.atZone(zone).toInstant();
      if (!startsAt.isAfter(now)) {
        continue;
      }
      Instant endsAt = start.plusMinutes(durationMinutes).atZone(zone).toInstant();
      slots.add(new SlotResponse(startsAt.toString(), endsAt.toString()));
    }
    return slots;
  }
}
