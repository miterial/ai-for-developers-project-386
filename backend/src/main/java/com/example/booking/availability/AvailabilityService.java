package com.example.booking.availability;

import com.example.booking.config.OwnerProperties;
import com.example.booking.meetingtype.MeetingType;
import com.example.booking.meetingtype.MeetingTypeService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class AvailabilityService {

  private static final int WINDOW_DAYS = 14;

  private final MeetingTypeService meetingTypeService;
  private final OwnerProperties ownerProperties;
  private final SlotSchedule slotSchedule;
  private final Clock clock;

  public AvailabilityService(
      MeetingTypeService meetingTypeService,
      OwnerProperties ownerProperties,
      SlotSchedule slotSchedule,
      Clock clock) {
    this.meetingTypeService = meetingTypeService;
    this.ownerProperties = ownerProperties;
    this.slotSchedule = slotSchedule;
    this.clock = clock;
  }

  public AvailabilityResponse availability(long meetingTypeId) {
    MeetingType meetingType = meetingTypeService.get(meetingTypeId);
    Instant now = clock.instant();
    ZoneId zone = ownerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();

    List<AvailabilityDayResponse> days = new ArrayList<>(WINDOW_DAYS);
    for (int offset = 1; offset <= WINDOW_DAYS; offset++) {
      LocalDate date = today.plusDays(offset);
      List<SlotResponse> slots =
          slotSchedule.slotsForDate(date, meetingType.durationMinutes()).stream()
              .filter(slot -> slot.startsAt().isAfter(now))
              .map(slot -> new SlotResponse(slot.startsAt().toString(), slot.endsAt().toString()))
              .toList();
      days.add(new AvailabilityDayResponse(date.toString(), slots));
    }
    return new AvailabilityResponse(zone.getId(), days);
  }
}
