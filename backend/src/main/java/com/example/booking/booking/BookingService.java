package com.example.booking.booking;

import com.example.booking.api.RequestValidationException;
import com.example.booking.availability.SlotSchedule;
import com.example.booking.availability.SlotSchedule.SlotInterval;
import com.example.booking.config.OwnerProperties;
import com.example.booking.meetingtype.MeetingType;
import com.example.booking.meetingtype.MeetingTypeService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

  private static final long CALENDAR_OWNER_ID = 1L;
  private static final int WINDOW_DAYS = 14;

  private final BookingRepository repository;
  private final MeetingTypeService meetingTypeService;
  private final SlotSchedule slotSchedule;
  private final OwnerProperties ownerProperties;
  private final Clock clock;

  public BookingService(
      BookingRepository repository,
      MeetingTypeService meetingTypeService,
      SlotSchedule slotSchedule,
      OwnerProperties ownerProperties,
      Clock clock) {
    this.repository = repository;
    this.meetingTypeService = meetingTypeService;
    this.slotSchedule = slotSchedule;
    this.ownerProperties = ownerProperties;
    this.clock = clock;
  }

  public List<Booking> listUpcoming() {
    Instant now = clock.instant();
    return repository.findAllUpcoming(CALENDAR_OWNER_ID, now);
  }

  @Transactional
  public Booking create(BookingDraft draft) {
    Optional<MeetingType> foundMeetingType = meetingTypeService.find(draft.meetingTypeId());
    if (foundMeetingType.isEmpty()) {
      throw new RequestValidationException(Map.of("meetingTypeId", "Meeting type not found"));
    }
    MeetingType meetingType = foundMeetingType.get();

    Instant now = clock.instant();
    Instant startsAt = draft.startsAt();
    Optional<SlotInterval> slot = validateAndFindSlot(meetingType, startsAt, now);
    if (slot.isEmpty()) {
      throw new RequestValidationException(Map.of("startsAt", startErrorMessage(startsAt, now)));
    }

    Instant endsAt = slot.get().endsAt();
    repository.lockCalendarOwner(CALENDAR_OWNER_ID);
    if (repository.hasOverlap(CALENDAR_OWNER_ID, startsAt, endsAt)) {
      throw new SlotUnavailableException();
    }
    long id =
        repository.create(CALENDAR_OWNER_ID, meetingType.id(), draft.guestName(), startsAt, endsAt);
    return new Booking(
        id, meetingType.id(), meetingType.name(), draft.guestName(), startsAt, endsAt);
  }

  private Optional<SlotInterval> validateAndFindSlot(
      MeetingType meetingType, Instant startsAt, Instant now) {
    if (!startsAt.isAfter(now)) {
      return Optional.empty();
    }
    ZoneId zone = ownerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();
    LocalDate date = startsAt.atZone(zone).toLocalDate();
    if (date.isBefore(today.plusDays(1)) || date.isAfter(today.plusDays(WINDOW_DAYS))) {
      return Optional.empty();
    }
    return slotSchedule.slotsForDate(date, meetingType.durationMinutes()).stream()
        .filter(interval -> interval.startsAt().equals(startsAt))
        .findFirst();
  }

  private String startErrorMessage(Instant startsAt, Instant now) {
    if (!startsAt.isAfter(now)) {
      return "Start time must be in the future";
    }
    ZoneId zone = ownerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();
    LocalDate date = startsAt.atZone(zone).toLocalDate();
    if (date.isBefore(today.plusDays(1)) || date.isAfter(today.plusDays(WINDOW_DAYS))) {
      return "Start time is outside the booking window";
    }
    return "Start time is not an available slot";
  }
}
