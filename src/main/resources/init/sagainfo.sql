declare
    RETVAL varchar2(2000):='##';
    e exception;
    pragma exception_init(e, -00942);
    l_count number;
begin
    begin
	    begin
    		execute immediate 'select count(1) from iftb_saga_lock' into l_count;
		exception when e then 
			execute immediate 'create table iftb_saga_lock(endpoint_name varchar2(200) primary key, lock_time timestamp)';
		end;
        begin
            execute immediate 'select app_version from iftb_saga_info' into RETVAL;
        exception when e then
            execute immediate 'create table iftb_saga_info (app_version varchar2(2000),install_date date)';
        end;
    exception when others then
        RETVAL :='###';
    end;
    ? := RETVAL;
end