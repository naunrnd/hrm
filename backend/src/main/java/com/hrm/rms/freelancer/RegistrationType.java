package com.hrm.rms.freelancer;

/**
 * MEMBER: 회원가입을 통해 본인이 직접 등록한 프리랜서.
 * POOL: 계약 여부와 무관하게 인력 Pool 확보를 위해 공유받아 등록한 프리랜서(로그인 계정 없음).
 */
public enum RegistrationType {
	MEMBER,
	POOL
}
