#![no_std]

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    loop {}
}

/// Count rejected orders (status zero).
///
/// # Safety
/// The caller must provide a readable, non-null buffer of len bytes
/// that stays alive and unchanged for this call.
#[no_mangle]
pub unsafe extern "C" fn rejected(data: *const u8, len: usize) -> usize {
    let statuses = unsafe { core::slice::from_raw_parts(data, len) };
    statuses.iter().filter(|&&status| status == 0).count()
}
