package com.example.booking.meetingtype;

import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class MeetingTypeService {

  private final MeetingTypeRepository repository;

  public MeetingTypeService(MeetingTypeRepository repository) {
    this.repository = repository;
  }

  public List<MeetingType> list() {
    return repository.findAll();
  }

  public MeetingType get(long id) {
    return repository.findById(id).orElseThrow(() -> new MeetingTypeNotFoundException(id));
  }

  public MeetingType create(MeetingTypeDraft draft) {
    return repository.create(draft);
  }
}
