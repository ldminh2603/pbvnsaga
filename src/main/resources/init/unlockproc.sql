declare
procedure pr_release_lock(p_endpoint in varchar2, p_num_lock_released out number)
is
begin
    delete iftb_saga_lock where endpoint_name = p_endpoint;
    p_num_lock_released := sql%rowcount;
    commit;
end;
begin
    pr_release_lock(?,?);
end