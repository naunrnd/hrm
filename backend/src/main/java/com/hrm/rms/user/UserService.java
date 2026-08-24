package com.hrm.rms.user;

import com.hrm.rms.common.dto.PageResponse;
import com.hrm.rms.common.exception.ResourceNotFoundException;
import com.hrm.rms.common.excel.ExcelRowReader;
import com.hrm.rms.common.excel.ExcelSheetWriter;
import com.hrm.rms.common.excel.ExcelValueParser;
import com.hrm.rms.common.excel.dto.BulkUploadResult;
import com.hrm.rms.common.excel.dto.BulkUploadRowError;
import com.hrm.rms.user.dto.UserCreateRequest;
import com.hrm.rms.user.dto.UserResponse;
import jakarta.validation.Validator;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional(readOnly = true)
public class UserService {

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final Validator validator;

	public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, Validator validator) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.validator = validator;
	}

	public PageResponse<UserResponse> findAll(String name, Role role, UserStatus status, Pageable pageable) {
		return PageResponse.from(userRepository.findAll(UserSpecification.filter(name, role, status), pageable)
				.map(UserResponse::from));
	}

	// 목록 화면의 엑셀 다운로드 기능. 화면에 적용된 검색 조건을 그대로 받아 페이징 없이 전체를 내려받는다.
	public byte[] exportToExcel(String name, Role role, UserStatus status) {
		List<User> users = userRepository.findAll(UserSpecification.filter(name, role, status));

		List<String> headers = List.of("이름", "이메일", "가입일", "사용자구분", "상태");

		DateTimeFormatter dateFormat = DateTimeFormatter.ISO_LOCAL_DATE;
		List<List<String>> rows = users.stream()
				.map(u -> List.of(
						u.getName(),
						u.getEmail(),
						u.getCreatedAt() != null ? u.getCreatedAt().toLocalDate().format(dateFormat) : "",
						roleLabel(u.getRole()),
						statusLabel(u.getStatus())))
				.toList();

		return ExcelSheetWriter.write("사용자 목록", headers, rows);
	}

	private String roleLabel(Role role) {
		return switch (role) {
			case ADMIN -> "관리자";
			case FREELANCER -> "프리랜서";
		};
	}

	private String statusLabel(UserStatus status) {
		return switch (status) {
			case ACTIVE -> "정상";
			case INACTIVE -> "비활성";
		};
	}

	@Transactional
	public UserResponse create(UserCreateRequest request) {
		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalStateException("이미 가입된 이메일입니다: " + request.email());
		}

		User user = new User(request.email(), passwordEncoder.encode(request.password()), request.role(),
				request.name());
		return UserResponse.from(userRepository.save(user));
	}

	@Transactional
	public UserResponse changeRole(Long id, Role role) {
		User user = userRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다. id=" + id));
		user.changeRole(role);
		return UserResponse.from(user);
	}

	@Transactional
	public UserResponse changeStatus(Long id, UserStatus status) {
		User user = userRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다. id=" + id));
		user.changeStatus(status);
		return UserResponse.from(user);
	}

	@Transactional
	public BulkUploadResult bulkCreate(MultipartFile file) {
		List<Map<String, String>> rows = ExcelRowReader.read(file);
		List<BulkUploadRowError> errors = new ArrayList<>();
		int rowNumber = 1;
		for (Map<String, String> row : rows) {
			rowNumber++;
			try {
				String name = ExcelValueParser.requireText(row, "이름");
				String email = ExcelValueParser.requireText(row, "이메일");
				String password = ExcelValueParser.requireText(row, "비밀번호");
				Role role = parseRole(ExcelValueParser.requireText(row, "역할"));

				UserCreateRequest request = new UserCreateRequest(email, password, role, name);
				ExcelValueParser.validate(validator, request);
				create(request);
			} catch (Exception e) {
				errors.add(new BulkUploadRowError(rowNumber, e.getMessage()));
			}
		}
		return BulkUploadResult.of(rows.size(), errors);
	}

	private Role parseRole(String value) {
		if (value.equals("관리자") || value.equalsIgnoreCase("ADMIN")) {
			return Role.ADMIN;
		}
		if (value.equals("프리랜서") || value.equalsIgnoreCase("FREELANCER")) {
			return Role.FREELANCER;
		}
		throw new IllegalArgumentException("'역할' 값은 관리자/프리랜서 중 하나여야 합니다: " + value);
	}
}
