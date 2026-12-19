package com.example.booking.availability;

import com.example.booking.booking.BookingInterval;
import com.example.booking.booking.BookingRepository;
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
  private static final long CALENDAR_OWNER_ID = 1L;

  private final MeetingTypeService meetingTypeService;
  private final OwnerProperties ownerProperties;
  private final SlotSchedule slotSchedule;
  private final BookingRepository bookingRepository;
  private final Clock clock;

  public AvailabilityService(
      MeetingTypeService meetingTypeService,
      OwnerProperties ownerProperties,
      SlotSchedule slotSchedule,
      BookingRepository bookingRepository,
      Clock clock) {
    this.meetingTypeService = meetingTypeService;
    this.ownerProperties = ownerProperties;
    this.slotSchedule = slotSchedule;
    this.bookingRepository = bookingRepository;
    this.clock = clock;
  }

  public AvailabilityResponse availability(long meetingTypeId) {
    MeetingType meetingType = meetingTypeService.get(meetingTypeId);
    Instant now = clock.instant();
    ZoneId zone = ownerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();
    List<BookingInterval> occupied = bookingRepository.findIntervals(CALENDAR_OWNER_ID);

    List<AvailabilityDayResponse> days = new ArrayList<>(WINDOW_DAYS);
    for (int offset = 1; offset <= WINDOW_DAYS; offset++) {
      LocalDate date = today.plusDays(offset);
      List<SlotResponse> slots =
          slotSchedule.slotsForDate(date, meetingType.durationMinutes()).stream()
              .filter(slot -> slot.startsAt().isAfter(now))
              .filter(slot ->
                  occupied.stream()
                      .noneMatch(booking ->
                          slot.startsAt().isBefore(booking.endsAt())
                              && slot.endsAt().isAfter(booking.startsAt())))
              .map(slot -> new SlotResponse(slot.startsAt().toString(), slot.endsAt().toString()))
              .toList();
      days.add(new AvailabilityDayResponse(date.toString(), slots));
    }
    return new AvailabilityResponse(zone.getId(), days);
  }
}
