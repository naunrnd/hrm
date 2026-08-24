package com.hrm.rms.contract;

public enum ContractStatus {
	// FREELANCER 본인이 모집중인 프로젝트에 지원한 초기 상태. ADMIN이 먼저 계약을
	// 제안하는 PROPOSED와는 시작 주체가 다르므로 별도 값으로 구분한다.
	APPLIED,
	PROPOSED,
	INTERVIEW,
	SIGNED,
	REJECTED
}
